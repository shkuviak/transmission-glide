import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Settings outlive a test, so each test changes settings of its own and puts them back. */
async function openSection(page: Page, name: string) {
	await page.keyboard.press(',');
	await page.getByRole('navigation').getByRole('link', { name }).click();
	await expect(page.getByRole('heading', { level: 2 })).toHaveText(name);
}

test('saves a setting at once and undoes it', async ({ page, daemon }) => {
	await daemon.rpc('session-set', { 'speed-limit-down': 100, 'speed-limit-down-enabled': false });
	const stored = () => daemon.settings('speed-limit-down', 'speed-limit-down-enabled');
	await openSection(page, 'Speed');
	await page.getByRole('switch', { name: 'Download' }).click();
	await expect.poll(stored).toEqual({ 'speed-limit-down': 100, 'speed-limit-down-enabled': true });
	const field = page.getByRole('spinbutton', { name: 'Download in KB/s', exact: true });
	await field.fill('250');
	await field.press('Enter');
	await expect.poll(stored).toEqual({ 'speed-limit-down': 250, 'speed-limit-down-enabled': true });

	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(field).toHaveValue('100');
	await expect.poll(stored).toEqual({ 'speed-limit-down': 100, 'speed-limit-down-enabled': true });
	await daemon.rpc('session-set', { 'speed-limit-down-enabled': false });
});

test('does not save what is not valid, and restores what is refused', async ({ page, daemon }) => {
	const { 'download-dir': folder } = await daemon.settings('download-dir');
	await openSection(page, 'Downloads');
	const field = page.getByRole('textbox', { name: 'Download folder' });
	await field.fill('relative/path');
	await field.press('Enter');
	expect(await daemon.settings('download-dir')).toEqual({ 'download-dir': folder });

	await page.route('**/transmission/rpc', (route) =>
		route.request().postDataJSON().method === 'session-set'
			? route.fulfill({ json: { result: 'no such folder', arguments: {} } })
			: route.continue()
	);
	await field.fill('/elsewhere');
	await field.press('Enter');
	await expect(page.getByText('Saving failed. no such folder')).toBeVisible();
	await expect(field).toHaveValue(String(folder));
});

test('schedules slow mode', async ({ page, daemon }) => {
	await daemon.rpc('session-set', { 'alt-speed-time-enabled': false, 'alt-speed-time-day': 127 });
	await openSection(page, 'Speed');
	await page.getByRole('switch', { name: 'Switch slow mode on and off by itself' }).click();
	await page.getByLabel('From').fill('22:30');
	await page.getByLabel('From').blur();
	await page.getByRole('button', { name: 'Sunday' }).click();
	await expect
		.poll(() => daemon.settings('alt-speed-time-begin', 'alt-speed-time-day'))
		.toEqual({ 'alt-speed-time-begin': 22 * 60 + 30, 'alt-speed-time-day': 126 });
	await daemon.rpc('session-set', { 'alt-speed-time-enabled': false, 'alt-speed-enabled': false });
});

test('switches slow mode from the list', async ({ page, daemon }) => {
	await daemon.rpc('session-set', { 'alt-speed-enabled': false });
	const button = page.getByRole('button', { name: 'Slow' });
	await expect(button).toHaveAttribute('aria-pressed', 'false');
	await page.keyboard.press('s');
	await expect(button).toHaveAttribute('aria-pressed', 'true');
	await expect
		.poll(() => daemon.settings('alt-speed-enabled'))
		.toEqual({ 'alt-speed-enabled': true });
	await daemon.rpc('session-set', { 'alt-speed-enabled': false });
});

test('keeps torrents safe from shortcuts, and comes back to them', async ({ page, daemon }) => {
	await daemon.addTorrent('a.iso');
	await page.locator('[data-torrent-row]').getByText('a.iso').click();
	await page.keyboard.press(',');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings');
	await page.keyboard.press('#');
	await page.keyboard.press('Space');
	await expect(page.getByRole('dialog')).toHaveCount(0);

	await page.keyboard.press('ControlOrMeta+k');
	await page.keyboard.type('settings net');
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { level: 2 })).toHaveText('Network');
	await page.keyboard.press('/');
	await expect(page.getByRole('textbox', { name: 'Search torrents' })).toBeFocused();
	await page.goBack();
	await page.keyboard.press('Escape');
	await expect(page.locator('[data-torrent-row]')).toHaveCount(1);
	await expect(page.getByRole('textbox', { name: 'Search torrents' })).not.toBeFocused();
});

test('makes a bandwidth group and puts a torrent in it', async ({ page, daemon }) => {
	const id = await daemon.addTorrent('a.iso');
	await openSection(page, 'Bandwidth groups');
	const name = `films ${Date.now()}`;
	await page.getByRole('button', { name: 'New group' }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('textbox').fill(name);
	await dialog.getByRole('combobox', { name: 'Upload' }).selectOption('Limit to');
	await dialog.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('button', { name })).toContainText('upload 1.0 MB/s');

	await page.keyboard.press('Escape');
	await page.locator('[data-torrent-row]').getByText('a.iso').click();
	const groupOf = async () => (await daemon.fieldsOf(id, 'group')).group;
	for (const [choice, expected] of [
		[name, name],
		['None', '']
	] as const) {
		await page.keyboard.press('o');
		await dialog.getByRole('combobox', { name: 'Bandwidth group' }).selectOption(choice);
		await dialog.getByRole('button', { name: 'Save' }).click();
		await expect(dialog).toHaveCount(0);
		expect(await groupOf()).toBe(expected);
	}
});

test('tests the port and updates the blocklist', async ({ page, daemon }) => {
	await daemon.rpc('session-set', { 'blocklist-enabled': true });
	// The real daemon would ask servers on the internet.
	const answers: Record<string, object> = {
		'port-test': { 'port-is-open': false },
		'blocklist-update': { 'blocklist-size': 1 }
	};
	await page.route('**/transmission/rpc', (route) => {
		const answer = answers[route.request().postDataJSON().method];
		return answer
			? route.fulfill({ json: { result: 'success', arguments: answer } })
			: route.continue();
	});
	// The page may have read the settings before they changed.
	await page.reload();
	await openSection(page, 'Network');
	await page.getByRole('button', { name: 'Test port' }).click();
	await expect(page.getByText('Closed to other peers')).toBeVisible();
	await page.getByRole('button', { name: 'Update now' }).click();
	await expect(page.getByText('The blocklist has 1 rule', { exact: true })).toBeVisible();
	await daemon.rpc('session-set', { 'blocklist-enabled': false });
});

test('moves torrents in the queue', async ({ page, daemon }) => {
	for (const name of ['a.iso', 'b.iso', 'c.iso']) await daemon.addTorrent(name);
	await page.getByRole('combobox', { name: 'Sort by' }).selectOption('Queue position');
	const rows = page.locator('[data-torrent-row]');
	await expect(rows).toContainText(['a.iso', 'b.iso', 'c.iso']);
	await rows.getByText('c.iso').click();
	await page.getByRole('button', { name: 'More actions' }).click();
	await page.getByRole('menuitem', { name: 'Move to the top of the queue' }).click();
	await expect(rows).toContainText(['c.iso', 'a.iso', 'b.iso']);
});

test('shows statistics', async ({ page, daemon: _daemon }) => {
	await openSection(page, 'Statistics');
	await expect(page.getByRole('main')).toContainText('Since the daemon started');
	await expect(page.getByRole('main')).toContainText('Daemon starts');
});
