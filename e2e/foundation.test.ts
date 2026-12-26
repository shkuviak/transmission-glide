import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

test.beforeEach(async ({ page, daemon: _emptied }) => {
	const errors: Error[] = [];
	page.on('pageerror', (error) => errors.push(error));
	await page.goto('');
	expect(errors).toEqual([]);
});

test('shows the daemon and follows torrents as they come and go', async ({ page, daemon }) => {
	await expect(page.getByText('The daemon has no torrents yet.')).toBeVisible();
	await expect(page.getByRole('complementary')).toContainText('4.0.5');
	await expect(page.getByRole('complementary')).toContainText('Free space');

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

	await page.getByRole('listitem').getByText('fedora.iso').click();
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

	await page.unroute('**/transmission/rpc');
	await page.getByRole('button', { name: 'Reconnect now' }).click();
	await expect(start).toBeEnabled();
	await expect(page.getByText('The daemon did not answer.')).toHaveCount(0);
});

test('remembers the theme', async ({ page }) => {
	const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
	await page.getByRole('button', { name: 'Change theme' }).click();
	await page.keyboard.press('d');
	await expect.poll(theme).toBe('dark');
	await page.reload();
	expect(await theme()).toBe('dark');
});

for (const colorScheme of ['light', 'dark'] as const) {
	test(`has no accessibility violations in ${colorScheme}`, async ({ page, daemon }) => {
		await page.emulateMedia({ colorScheme });
		await daemon.addTorrent('one.iso');
		await daemon.rpc('torrent-start', { ids: [await daemon.addTorrent('two.iso')] });
		await page.getByText('two.iso').click();
		const { violations } = await new AxeBuilder({ page }).analyze();
		expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join('\n')}`)).toEqual([]);
	});
}

test('fits a phone screen', async ({ page, daemon }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await daemon.addTorrent(`${'a very long name '.repeat(10)}.iso`);
	await expect(page.getByRole('listitem')).toBeVisible();
	const overflow = () =>
		document.documentElement.scrollWidth - document.documentElement.clientWidth;
	expect(await page.evaluate(overflow)).toBe(0);
});
