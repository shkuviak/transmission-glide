import { expect, test } from './fixtures';

test('shows the daemon and follows torrents as they come and go', async ({
	page,
	daemon,
	servedBy
}) => {
	await expect(page.getByText('The daemon has no torrents yet.')).toBeVisible();
	const status = page.getByRole('region', { name: 'Daemon' });
	await expect(status).toContainText(servedBy === 'old' ? '4.0.5' : '4.1.5');
	await expect(status).toContainText('Free space');

	const id = await daemon.addTorrent('debian.iso');
	const row = page.getByRole('listitem').filter({ hasText: 'debian.iso' });
	await expect(row).toContainText('Stopped · 0 B of 5.0 MB');

	await daemon.rpc('torrent-remove', { ids: [id] });
	await expect(row).toHaveCount(0);
});

test('starts and stops a torrent with the ring and with the keyboard', async ({ page, daemon }) => {
	const id = await daemon.addTorrent('fedora.iso');
	await page.getByRole('button', { name: 'Start fedora.iso' }).click();
	await expect(page.getByRole('button', { name: 'Stop fedora.iso' })).toBeVisible();
	await expect.poll(() => daemon.statusOf(id)).toBe(4);

	await page.getByText('fedora.iso').click();
	await page.keyboard.press('Space');
	await expect(page.getByRole('button', { name: 'Start fedora.iso' })).toBeVisible();
	await expect.poll(() => daemon.statusOf(id)).toBe(0);
});

test('keeps the list when the daemon disappears, and recovers', async ({ page, daemon }) => {
	await daemon.addTorrent('arch.iso');
	const start = page.getByRole('button', { name: 'Start arch.iso' });
	await expect(start).toBeEnabled();

	await page.route('**/transmission/rpc', (route) => route.abort());
	await expect(page.getByText('The daemon did not answer.')).toBeVisible();
	await expect(start).toBeDisabled();
	await expect(page.getByRole('button', { name: 'Add torrents' })).toBeDisabled();

	await page.unroute('**/transmission/rpc');
	await page.getByRole('button', { name: 'Reconnect now' }).click();
	await expect(start).toBeEnabled();
	await expect(page.getByText('The daemon did not answer.')).toHaveCount(0);
});

test('changes the theme with the button', async ({ page }) => {
	const theme = () => page.evaluate(() => document.documentElement.dataset.theme ?? 'auto');
	const overflow = await page
		.getByRole('region', { name: 'Daemon' })
		.evaluate((region) => region.scrollWidth - region.clientWidth);
	expect(overflow).toBe(0);
	const seen = new Set<string>();
	for (let i = 0; i < 3; i++) {
		await page.getByRole('button', { name: 'Change theme' }).click();
		seen.add(await theme());
		await expect(page.getByText(`Theme: ${await theme()}`)).toBeVisible();
	}
	expect([...seen].sort()).toEqual(['auto', 'dark', 'light']);
});

test('remembers the theme and other preferences', async ({ page }) => {
	const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
	await page.keyboard.press('d');
	await page.keyboard.press('d');
	await page.getByRole('combobox', { name: 'Sort by' }).selectOption('Name');
	await expect.poll(theme).toBe('dark');
	await page.reload();
	expect(await theme()).toBe('dark');
	await expect(page.getByRole('combobox', { name: 'Sort by' })).toHaveValue('name');
});

test('cannot be shown in a frame of another site', async ({ request, localServer }) => {
	test.skip(!localServer, 'The daemon sends its own headers.');
	const headers = (await request.get('')).headers();
	expect(headers['x-frame-options']).toBe('DENY');
	expect(headers['content-security-policy']).toBe("frame-ancestors 'none'");
});
