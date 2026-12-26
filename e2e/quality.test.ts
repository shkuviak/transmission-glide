import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

async function expectAccessible(page: Page, { except = [] }: { except?: string[] } = {}) {
	// Half-finished fades have misleading contrast.
	await page.evaluate(() =>
		Promise.allSettled(document.getAnimations().map((animation) => animation.finished))
	);
	const { violations } = await new AxeBuilder({ page }).disableRules(except).analyze();
	expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join('\n')}`)).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
	test.describe(`has no accessibility violations in ${colorScheme}`, () => {
		test.use({ colorScheme });
		test.beforeEach(async ({ page, daemon }) => {
			await daemon.addTorrent('one.iso', { labels: ['linux'] });
			await daemon.addTorrent('two.iso', { paused: false });
			await page.getByText('two.iso').click();
		});

		test('in the list and the details', async ({ page }) => {
			for (const tab of ['Files', 'Peers', 'Trackers', 'Overview']) {
				await page.getByRole('tab', { name: tab }).click();
				await expect(page.getByRole('tabpanel')).not.toBeEmpty();
				await expectAccessible(page);
			}
			await page.getByRole('button', { name: 'More actions' }).click();
			await expect(page.getByRole('menu')).toBeVisible();
			// Like a dialog, an open menu lies outside the landmarks of the page.
			await expectAccessible(page, { except: ['region'] });
			await page.keyboard.press('Escape');
			await page.keyboard.press('ControlOrMeta+a');
			await expectAccessible(page);
		});

		test('in the settings', async ({ page }) => {
			await page.keyboard.press(',');
			for (const link of await page.getByRole('navigation').getByRole('link').all()) {
				await link.click();
				await expect(page.getByRole('main').getByText('Loading…')).toHaveCount(0);
				await expectAccessible(page);
			}
		});

		for (const shortcuts of [
			['ControlOrMeta+k', 'a', '?', '#'],
			['l', 'm', 'r', 'o']
		]) {
			test(`in the dialogs behind ${shortcuts.join(', ')}`, async ({ page }) => {
				for (const shortcut of shortcuts) {
					await page.keyboard.press(shortcut);
					await expect(page.getByRole('dialog')).toBeVisible();
					await expectAccessible(page);
					await page.keyboard.press('Escape');
					await expect(page.getByRole('dialog')).toHaveCount(0);
				}
			});
		}
	});
}

test('works on a phone', async ({ page, daemon }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await daemon.addTorrent(`${'a very long name '.repeat(10)}.iso`, { labels: ['linux'] });
	await daemon.addTorrent('short.iso');
	const rows = page.locator('[data-torrent-row]');
	await expect(rows).toHaveCount(2);
	const overflow = () =>
		document.documentElement.scrollWidth - document.documentElement.clientWidth;
	expect(await page.evaluate(overflow)).toBe(0);

	await page.getByRole('button', { name: 'Filters', exact: true }).click();
	await page.getByRole('combobox', { name: 'Sort by' }).selectOption('Size');
	await page.getByRole('navigation').getByRole('button', { name: 'linux' }).click();
	await expect(rows).toHaveCount(1);
	await expect(page.getByRole('navigation')).toBeHidden();

	await rows.first().getByText('a very long name').click();
	const sheet = page.getByRole('dialog', { name: 'Details' });
	await expect(sheet).toBeVisible();
	await sheet.getByRole('tab', { name: 'Files' }).click();
	await expect(sheet.getByRole('checkbox')).toBeVisible();
	expect(await page.evaluate(overflow)).toBe(0);
	await expectAccessible(page);

	// A dialog opened from the sheet gives the focus back to it.
	await sheet.getByRole('button', { name: 'Labels' }).click();
	await expect(page.getByRole('dialog', { name: 'Labels' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog', { name: 'Labels' })).toHaveCount(0);
	await expect(sheet).toBeVisible();
	await sheet.getByRole('button', { name: 'Close details' }).click();
	await expect(sheet).toHaveCount(0);
});

test('shows settings on a phone one level at a time', async ({ page, daemon: _daemon }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.getByRole('button', { name: 'Filters', exact: true }).click();
	await page.getByRole('button', { name: 'Settings' }).click();
	await page.getByRole('link', { name: 'Speed' }).click();
	await expect(page.getByRole('heading', { level: 2 })).toHaveText('Speed');
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		)
	).toBe(0);
	await expectAccessible(page);
	await page.getByRole('link', { name: 'Settings' }).click();
	await page.getByRole('link', { name: 'Torrents' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('All torrents');
});
