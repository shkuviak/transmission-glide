import { expect, test } from './fixtures';
import { createMetainfo } from './test-daemon';

const magnet = (digit: number, name: string) =>
	`magnet:?xt=urn:btih:${String(digit).repeat(40)}&dn=${name}`;

test('adds several links, and keeps the ones that fail', async ({ page, daemon }) => {
	await page.locator('header').getByRole('button', { name: 'Add torrents' }).click();
	const dialog = page.getByRole('dialog', { name: 'Add torrents' });
	const links = dialog.getByLabel('Magnet links');
	await expect(dialog.getByText(/ free$/)).toBeVisible();
	await links.fill(`${magnet(1, 'one')}\nnonsense\n${magnet(2, 'two')}`);
	await dialog.getByLabel('Labels').fill('linux, iso');
	await dialog.getByRole('switch', { name: 'Start immediately' }).click();
	await dialog.getByRole('button', { name: 'Add', exact: true }).click();

	await expect(dialog.getByRole('alert')).toContainText('nonsense: not a magnet link');
	await expect(links).toHaveValue('nonsense');
	expect(await daemon.names()).toEqual(['one', 'two']);
	const { torrents } = await daemon.rpc('torrent-get', { fields: ['labels', 'status'] });
	expect(torrents).toEqual([
		{ labels: ['linux', 'iso'], status: 0 },
		{ labels: ['linux', 'iso'], status: 0 }
	]);

	await links.fill(magnet(1, 'one'));
	await dialog.getByRole('button', { name: 'Add', exact: true }).click();
	await expect(dialog).toHaveCount(0);
	await expect(page.getByText('Already in the list: one')).toBeVisible();
});

test('adds a .torrent file', async ({ page, daemon }) => {
	await page.locator('header').getByRole('button', { name: 'Add torrents' }).click();
	const dialog = page.getByRole('dialog', { name: 'Add torrents' });
	await dialog.locator('input[type=file]').setInputFiles([
		{ name: 'a.torrent', mimeType: 'application/x-bittorrent', buffer: createMetainfo('a.iso') },
		{ name: 'bad.torrent', mimeType: 'application/x-bittorrent', buffer: Buffer.from('oops') }
	]);
	await expect(dialog.getByRole('group')).toContainText('a.iso');
	await expect(dialog.getByRole('alert')).toContainText(
		'bad.torrent: This is not a .torrent file.'
	);
	await dialog.getByRole('button', { name: 'Add', exact: true }).click();
	await expect(page.locator('[data-torrent-row]')).toContainText('a.iso');
	expect(await daemon.names()).toEqual(['a.iso']);
});

test('opens the sheet when a magnet link is pasted anywhere', async ({ page }) => {
	await expect(page.getByText('The daemon has no torrents yet.')).toBeVisible();
	await page.evaluate(
		(text) => {
			const clipboardData = new DataTransfer();
			clipboardData.setData('text/plain', text);
			// Firefox drops the data when it is given to the constructor.
			const event = new ClipboardEvent('paste');
			Object.defineProperty(event, 'clipboardData', { value: clipboardData });
			window.dispatchEvent(event);
		},
		magnet(3, 'three')
	);
	await expect(page.getByLabel('Magnet links')).toHaveValue(magnet(3, 'three'));
});
