import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const rows = (page: Page) => page.locator('[data-torrent-row]');
const heading = (page: Page) => page.getByRole('heading', { level: 1 });

test('filters by label and search, and clears both', async ({ page, daemon }) => {
	await daemon.addTorrent('debian.iso', { labels: ['linux'] });
	await daemon.addTorrent('ubuntu.iso', { labels: ['linux'] });
	await daemon.addTorrent('sintel.mkv', { labels: ['films'] });
	await expect(rows(page)).toHaveCount(3);

	await page.getByRole('navigation').getByRole('button', { name: 'linux' }).click();
	await expect(rows(page)).toHaveCount(2);
	await expect(heading(page)).toHaveText('linux');

	await page.keyboard.press('/');
	await page.keyboard.type('sintel');
	await expect(page.getByText('No torrents match.')).toBeVisible();
	await page.getByRole('button', { name: 'Clear filters and search' }).click();
	await expect(rows(page)).toHaveCount(3);
});

test('selects with mouse and keyboard, and acts on the selection', async ({ page, daemon }) => {
	for (const name of ['a.iso', 'b.iso', 'c.iso', 'd.iso']) await daemon.addTorrent(name);
	await page.getByText('a.iso').click();
	await page.getByText('c.iso').click({ modifiers: ['Shift'] });
	await expect(heading(page)).toHaveText('3 selected');
	await page.getByText('b.iso').click({ modifiers: ['ControlOrMeta'] });
	await expect(heading(page)).toHaveText('2 selected');
	await page.keyboard.press('Escape');
	await expect(heading(page)).toHaveText('All torrents');

	await rows(page).getByText('b.iso').click();
	await page.keyboard.press('Shift+ArrowDown');
	await page.keyboard.press('Shift+ArrowDown');
	await expect(heading(page)).toHaveText('3 selected');
	await page.locator('header').getByRole('button', { name: 'Start' }).click();
	await expect(page.getByRole('button', { name: /^Stop [bcd]\.iso/ })).toHaveCount(3);
	await expect(page.getByRole('button', { name: 'Start a.iso' })).toBeVisible();
});

test('never acts on torrents hidden by a filter', async ({ page, daemon }) => {
	await daemon.addTorrent('keep.iso');
	await daemon.addTorrent('drop.iso');
	await expect(rows(page)).toHaveCount(2);
	await page.keyboard.press('ControlOrMeta+a');
	await expect(heading(page)).toHaveText('2 selected');
	await page.getByRole('button', { name: 'Done' }).click();

	await page.keyboard.press('/');
	await page.keyboard.type('drop');
	await page.keyboard.press('Enter');
	await page.keyboard.press('ControlOrMeta+a');
	await page.keyboard.press('#');
	await expect(page.getByRole('dialog')).toContainText('“drop.iso”');
	await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
	await expect.poll(() => daemon.names()).toEqual(['keep.iso']);
});

test('confirms before deleting files, and can be cancelled', async ({ page, daemon }) => {
	await daemon.addTorrent('one.iso');
	await daemon.addTorrent('two.iso');
	await expect(rows(page)).toHaveCount(2);
	await page.keyboard.press('ControlOrMeta+a');
	await page.getByRole('button', { name: 'Delete with files' }).click();
	const dialog = page.getByRole('dialog', { name: 'Delete 2 torrents and the files?' });
	await expect(dialog).toContainText('This can’t be undone.');
	await page.keyboard.press('Escape');
	await expect(dialog).toHaveCount(0);
	expect(await daemon.names()).toHaveLength(2);

	await page.getByRole('button', { name: 'Delete with files' }).click();
	await dialog.getByRole('button', { name: 'Delete with files' }).click();
	await expect(rows(page)).toHaveCount(0);
	expect(await daemon.names()).toEqual([]);
});

/** Waits for the focus, because the browser is told to type faster than anyone could. */
async function openPalette(page: Page) {
	await page.keyboard.press('ControlOrMeta+k');
	await expect(page.getByRole('dialog').getByRole('combobox')).toBeFocused();
}

test('runs commands and finds torrents from the palette', async ({ page, daemon }) => {
	await daemon.addTorrent('debian.iso');
	const id = await daemon.addTorrent('fedora.iso');
	await expect(rows(page)).toHaveCount(2);

	await openPalette(page);
	await page.keyboard.type('fedora');
	await expect(page.getByRole('option', { name: /fedora\.iso/ })).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.locator('[aria-current=true]')).toContainText('fedora.iso');

	await openPalette(page);
	await expect(page.getByRole('dialog')).toContainText('fedora.iso');
	await page.keyboard.type('start');
	await page.keyboard.press('Enter');
	await expect.poll(() => daemon.statusOf(id)).toBe(4);

	await openPalette(page);
	await page.keyboard.type('search');
	await page.keyboard.press('Enter');
	await expect(page.getByRole('textbox', { name: 'Search torrents' })).toBeFocused();
});

test('keeps the page light with 2,000 torrents, errors first', async ({ page }) => {
	await page.route('**/transmission/rpc', async (route) => {
		const { method, arguments: args } = route.request().postDataJSON();
		// Only the list; details are asked for in another format.
		if (method !== 'torrent-get' || args.format !== 'table') return route.continue();
		const value = (key: string, i: number) =>
			({
				id: i,
				hashString: `hash-${i}`,
				name: `torrent ${String(i).padStart(4, '0')}`,
				labels: [],
				trackers: [],
				downloadDir: '/downloads',
				errorString: i === 1999 ? 'No data found!' : '',
				error: i === 1999 ? 3 : 0,
				metadataPercentComplete: 1
			})[key] ?? 0;
		const torrents = [
			args.fields,
			...Array.from({ length: 2000 }, (_, i) => args.fields.map((key: string) => value(key, i)))
		];
		return route.fulfill({ json: { result: 'success', arguments: { torrents, removed: [] } } });
	});
	await page.reload();
	await expect(rows(page).first()).toContainText('No data found!');
	await expect(page.getByRole('heading', { name: 'Needs attention' })).toBeVisible();
	expect(await rows(page).count()).toBeLessThan(40);

	// Going to the last row by palette scrolls there.
	await openPalette(page);
	await page.keyboard.type('1998');
	await page.keyboard.press('Enter');
	await expect(page.locator('[aria-current=true]')).toBeInViewport();
	expect(await rows(page).count()).toBeLessThan(40);
});

test('keeps the title readable next to the details', async ({ page, daemon: _daemon }) => {
	await page.setViewportSize({ width: 1130, height: 700 });
	await expect(page.getByRole('complementary', { name: 'Details' })).toBeVisible();
	const isCut = await heading(page).evaluate((title) => title.scrollWidth > title.clientWidth);
	expect(isCut).toBe(false);
});
