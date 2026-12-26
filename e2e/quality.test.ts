import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

async function expectAccessible(page: Page) {
	// Half-finished fades have misleading contrast.
	await page.evaluate(() =>
		Promise.allSettled(document.getAnimations().map((animation) => animation.finished))
	);
	const { violations } = await new AxeBuilder({ page }).analyze();
	expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join('\n')}`)).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
	test(`has no accessibility violations in ${colorScheme}`, async ({ page, daemon }) => {
		await page.emulateMedia({ colorScheme });
		await daemon.addTorrent('one.iso', { labels: ['linux'] });
		await daemon.addTorrent('two.iso', { paused: false });
		await page.getByText('two.iso').click();
		await expectAccessible(page);

		for (const shortcut of ['ControlOrMeta+k', 'a', '?', '#']) {
			await page.keyboard.press(shortcut);
			await expect(page.getByRole('dialog')).toBeVisible();
			await expectAccessible(page);
			await page.keyboard.press('Escape');
			await expect(page.getByRole('dialog')).toHaveCount(0);
		}
		await page.keyboard.press('x');
		await expectAccessible(page);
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
});
