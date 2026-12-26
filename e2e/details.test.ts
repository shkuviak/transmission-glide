import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const pane = (page: Page) => page.getByRole('complementary', { name: 'Details' });
const dialog = (page: Page) => page.getByRole('dialog');

async function openTab(page: Page, torrent: string, tab: string) {
	await page.locator('[data-torrent-row]').getByText(torrent, { exact: true }).click();
	await pane(page).getByRole('tab', { name: tab }).click();
}

test('opens, follows the current torrent and closes', async ({ page, daemon }) => {
	await daemon.addTorrent('a.iso');
	await daemon.addTorrent('b.iso');
	await expect(pane(page)).toContainText('Select a torrent');
	await page.locator('[data-torrent-row]').getByText('a.iso').click();
	await expect(pane(page).getByRole('heading', { level: 2 })).toHaveText('a.iso');
	await expect(pane(page)).toContainText('Private, trackers only');
	await page.keyboard.press('j');
	await expect(pane(page).getByRole('heading', { level: 2 })).toHaveText('b.iso');
	await page.keyboard.press('Shift+ArrowUp');
	await expect(pane(page).getByRole('heading', { level: 2 })).toHaveText('2 torrents');

	await page.keyboard.press('Escape');
	await page.keyboard.press('Escape');
	await expect(pane(page)).toHaveCount(0);
	await page.keyboard.press('Enter');
	await expect(pane(page)).toBeVisible();
});

test('has a close button whatever it shows', async ({ page, daemon }) => {
	await daemon.addTorrent('a.iso');
	await daemon.addTorrent('b.iso');
	const rows = page.locator('[data-torrent-row]');
	await expect(rows).toHaveCount(2);
	const closeAndReopen = async () => {
		await pane(page).getByRole('button', { name: 'Close details' }).click();
		await expect(pane(page)).toHaveCount(0);
		await page.getByRole('button', { name: 'Show or hide details' }).click();
	};
	await expect(pane(page)).toContainText('Select a torrent');
	await closeAndReopen();
	await rows.getByText('a.iso').click();
	await expect(pane(page).getByRole('heading', { level: 2 })).toHaveText('a.iso');
	await closeAndReopen();
	await page.keyboard.press('ControlOrMeta+a');
	await expect(pane(page).getByRole('heading', { level: 2 })).toHaveText('2 torrents');
	await closeAndReopen();
	await expect(pane(page)).toContainText('2 torrents');
});

test('asks only for what the open tab shows', async ({ page, daemon }) => {
	await daemon.addTorrent('a.iso');
	const asked = new Set<string>();
	page.on('request', (request) => {
		const { arguments: args } = request.postDataJSON() ?? {};
		for (const field of ['peers', 'trackerStats', 'files']) {
			if (args?.fields?.includes(field)) asked.add(field);
		}
	});
	await openTab(page, 'a.iso', 'Peers');
	await expect(pane(page)).toContainText('has no peers');
	expect([...asked]).toEqual(['peers']);
	await pane(page).getByRole('tab', { name: 'Trackers' }).click();
	await expect(pane(page)).toContainText('http://127.0.0.1:1/announce');
	asked.clear();
	await page.waitForResponse(
		(response) => response.request().postData()?.includes('trackerStats') ?? false
	);
	expect([...asked]).toEqual(['trackerStats']);
});

test('chooses files and priorities', async ({ page, daemon }) => {
	const id = await daemon.addTorrent('show', { files: ['e1.mkv', 'e2.mkv', 'subs/en.srt'] });
	const wanted = async () => (await daemon.fieldsOf(id, 'wanted')).wanted;
	await openTab(page, 'show', 'Files');
	const checkbox = (name: string) => pane(page).getByRole('checkbox', { name: `Download ${name}` });

	await checkbox('e1.mkv').click();
	await expect(checkbox('show')).toHaveAttribute('aria-checked', 'mixed');
	await expect.poll(wanted).toEqual([0, 1, 1]);
	await checkbox('show').click();
	await expect.poll(wanted).toEqual([1, 1, 1]);
	await checkbox('subs').click();
	await expect.poll(wanted).toEqual([1, 1, 0]);

	await pane(page).getByRole('button', { name: 'Options for e2.mkv' }).click();
	await page.getByRole('menuitemradio', { name: 'High priority' }).click();
	await expect(page.getByRole('menu')).toHaveCount(0);
	await expect(pane(page)).toContainText('high priority');
	await expect
		.poll(async () => (await daemon.fieldsOf(id, 'priorities')).priorities)
		.toEqual([0, 1, 0]);
});

test('leaves the keyboard to an open menu', async ({ page, daemon }) => {
	await daemon.addTorrent('a.iso');
	await page.locator('[data-torrent-row]').getByText('a.iso').click();
	await pane(page).getByRole('button', { name: 'More actions' }).click();
	await page.keyboard.press('l');
	await expect(dialog(page)).toHaveCount(0);
	await page.keyboard.press('Escape');
	await expect(page.getByRole('menu')).toHaveCount(0);
	await expect(pane(page)).toBeVisible();
});

test('puts a file back when the daemon refuses the change', async ({ page, daemon }) => {
	await daemon.addTorrent('a.iso');
	await openTab(page, 'a.iso', 'Files');
	const checkbox = pane(page).getByRole('checkbox');
	await page.route('**/transmission/rpc', (route) =>
		route.request().postDataJSON().method === 'torrent-set'
			? route.fulfill({ json: { result: 'read-only disk', arguments: {} } })
			: route.continue()
	);
	await checkbox.click();
	await expect(page.getByText('Changing the files failed. read-only disk')).toBeVisible();
	await expect(checkbox).toHaveAttribute('aria-checked', 'true');
});

test('renames a file and the whole torrent', async ({ page, daemon }) => {
	const id = await daemon.addTorrent('show', { files: ['e1.mkv', 'e2.mkv'] });
	await openTab(page, 'show', 'Files');
	await pane(page).getByRole('button', { name: 'Options for e1.mkv' }).click();
	await page.getByRole('menuitem', { name: 'Rename' }).click();
	const field = dialog(page).getByRole('textbox');
	await expect(field).toBeFocused();
	await field.fill('e2.mkv');
	await page.keyboard.press('Enter');
	await expect(dialog(page).getByRole('alert')).toContainText('already in use');
	await field.fill('pilot.mkv');
	await page.keyboard.press('Enter');
	await expect(dialog(page)).toHaveCount(0);
	await expect(pane(page).getByText('pilot.mkv')).toBeVisible();

	await page.keyboard.press('r');
	await dialog(page).getByRole('textbox').fill('series');
	await page.keyboard.press('Enter');
	await expect(pane(page).getByRole('heading', { level: 2 })).toHaveText('series');
	expect(await daemon.fieldsOf(id, 'name', 'files')).toMatchObject({
		name: 'series',
		files: [{ name: 'series/pilot.mkv' }, { name: 'series/e2.mkv' }]
	});
});

test('edits labels of several torrents without losing their own', async ({ page, daemon }) => {
	const a = await daemon.addTorrent('a.iso', { labels: ['linux', 'old'] });
	const b = await daemon.addTorrent('b.iso', { labels: ['old'] });
	await expect(page.locator('[data-torrent-row]')).toHaveCount(2);
	await page.keyboard.press('ControlOrMeta+a');
	await page.keyboard.press('l');
	await expect(dialog(page).getByRole('checkbox', { name: 'linux' })).toHaveAttribute(
		'aria-checked',
		'mixed'
	);
	await dialog(page).getByRole('checkbox', { name: 'old' }).click();
	await dialog(page).getByRole('textbox').fill('new');
	await dialog(page).getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('navigation').getByRole('button', { name: /^new/ })).toBeVisible();
	const labels = async (id: string) => (await daemon.fieldsOf(id, 'labels')).labels;
	await expect.poll(() => labels(a)).toEqual(['linux', 'new']);
	await expect.poll(() => labels(b)).toEqual(['new']);
});

test('moves a torrent', async ({ page, daemon }) => {
	const id = await daemon.addTorrent('a.iso');
	await page.locator('[data-torrent-row]').getByText('a.iso').click();
	await page.keyboard.press('m');
	await dialog(page).getByRole('combobox', { name: 'Folder' }).fill('/downloads/other');
	await dialog(page).getByRole('button', { name: 'Move' }).click();
	await expect(page.getByText('Moving 1 torrent to /downloads/other')).toBeVisible();
	await expect
		.poll(async () => (await daemon.fieldsOf(id, 'downloadDir')).downloadDir)
		.toBe('/downloads/other');
	await expect(pane(page)).toContainText('/downloads/other');
});

test('edits trackers, and names an address that is wrong', async ({ page, daemon }) => {
	const id = await daemon.addTorrent('a.iso');
	await openTab(page, 'a.iso', 'Trackers');
	await pane(page).getByRole('button', { name: 'Edit' }).click();
	const field = dialog(page).getByRole('textbox');
	await expect(field).toHaveValue('http://127.0.0.1:1/announce');
	const save = dialog(page).getByRole('button', { name: 'Save' });
	await field.fill('http://127.0.0.1:1/announce\n\nnonsense');
	await expect(dialog(page)).toContainText('Not a tracker address: nonsense');
	await expect(save).toBeDisabled();
	await field.fill('http://127.0.0.1:1/announce\n\nudp://127.0.0.1:2');
	await save.click();
	await expect(pane(page)).toContainText('udp://127.0.0.1:2');
	expect((await daemon.fieldsOf(id, 'trackerList')).trackerList).toBe(
		'http://127.0.0.1:1/announce\n\nudp://127.0.0.1:2\n'
	);
});

test('changes only the limits the user touched', async ({ page, daemon }) => {
	const a = await daemon.addTorrent('a.iso', { bandwidthPriority: 1 });
	const b = await daemon.addTorrent('b.iso');
	await expect(page.locator('[data-torrent-row]')).toHaveCount(2);
	await page.keyboard.press('ControlOrMeta+a');
	await page.keyboard.press('o');
	await expect(dialog(page).getByRole('combobox', { name: 'Priority' })).toContainText(
		'Different values'
	);
	await dialog(page).getByRole('combobox', { name: 'Download' }).selectOption('Limit to');
	await dialog(page).getByRole('spinbutton', { name: 'Download in KB/s' }).fill('250');
	await dialog(page).getByRole('combobox', { name: 'By ratio' }).selectOption('Never');
	await dialog(page).getByRole('button', { name: 'Save' }).click();
	await expect(dialog(page)).toHaveCount(0);
	const expected = { downloadLimited: true, downloadLimit: 250, seedRatioMode: 2 };
	const fields = [...Object.keys(expected), 'bandwidthPriority'];
	expect(await daemon.fieldsOf(a, ...fields)).toEqual({ ...expected, bandwidthPriority: 1 });
	expect(await daemon.fieldsOf(b, ...fields)).toEqual({ ...expected, bandwidthPriority: 0 });
});

test('copies the folder from the overview', async ({ page, daemon, context, browserName }) => {
	if (browserName === 'chromium') await context.grantPermissions(['clipboard-write']);
	await daemon.addTorrent('a.iso', { 'download-dir': '/downloads/some folder' });
	await page.locator('[data-torrent-row]').getByText('a.iso').click();
	await pane(page).getByRole('button', { name: 'Copy folder path' }).click();
	await expect(page.getByText('Copied the folder path')).toBeVisible();
	const search = page.getByRole('textbox', { name: 'Search torrents' });
	await search.press('ControlOrMeta+v');
	await expect(search).toHaveValue('/downloads/some folder');
});

for (const isSecure of [true, false]) {
	const address = isSecure ? 'a secure' : 'an insecure';
	test(`copies a magnet link on ${address} address`, async ({
		page,
		daemon,
		context,
		browserName
	}) => {
		// The other browsers have no such permissions.
		if (browserName === 'chromium') {
			await context.grantPermissions(['clipboard-read', 'clipboard-write']);
		}
		if (!isSecure) {
			await page.addInitScript(() => {
				Object.defineProperty(window, 'isSecureContext', { value: false });
			});
			await page.reload();
		}
		const id = await daemon.addTorrent('a.iso');
		await page.locator('[data-torrent-row]').getByText('a.iso').click();
		await page.getByRole('button', { name: 'More actions' }).click();
		await page.getByRole('menuitem', { name: 'Copy magnet link' }).click();
		await expect(page.getByText('Copied the magnet link')).toBeVisible();
		expect(await page.evaluate(() => window.isSecureContext)).toBe(isSecure);
		// Pasting works in every browser; reading the clipboard from a script does not.
		const search = page.getByRole('textbox', { name: 'Search torrents' });
		await search.press('ControlOrMeta+v');
		await expect(search).toHaveValue(new RegExp(id));
	});
}
