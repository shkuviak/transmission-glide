import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Takes the place of the browser's notifications, which tests cannot see. */
async function fakeNotifications(page: Page) {
	await page.addInitScript(() => {
		const shown: FakeNotification[] = [];
		class FakeNotification {
			static permission = 'default';
			static requestPermission = async () => (FakeNotification.permission = 'granted');
			onclick?: () => void;
			readonly body: string;
			constructor(_title: string, { body }: { body: string }) {
				this.body = body;
				shown.push(this);
			}
			close() {}
		}
		Object.assign(window, { Notification: FakeNotification, shown });
	});
	await page.reload();
}

/** Pretends that the torrent, which has no data, is being downloaded or is complete. */
async function fakeProgress(page: Page) {
	const fake = { isComplete: false };
	await page.route('**/transmission/rpc', async (route) => {
		const { method, arguments: args } = route.request().postDataJSON();
		if (method !== 'torrent-get' || args.format !== 'table') return route.continue();
		const response = await route.fetch();
		if (response.status() !== 200) return route.fulfill({ response });
		const json = await response.json();
		const [keys, ...rows] = json.arguments.torrents;
		for (const row of rows) {
			row[keys.indexOf('status')] = fake.isComplete ? 6 : 4;
			row[keys.indexOf('percentDone')] = fake.isComplete ? 1 : 0.5;
			row[keys.indexOf('leftUntilDone')] = fake.isComplete ? 0 : 2_500_000;
		}
		return route.fulfill({ json });
	});
	return fake;
}

/** Going to another `#` address of the same page would not load it again. */
async function openAnew(page: Page, address: string) {
	await page.goto('about:blank');
	await page.goto(address);
}

const row = (page: Page) => page.locator('[data-torrent-row]');

async function turnOnMessages(page: Page) {
	await page.keyboard.press(',');
	await page.getByRole('link', { name: 'This browser' }).click();
	await page.getByRole('switch', { name: 'Tell me about finished downloads' }).click();
	await page.getByRole('link', { name: 'Torrents' }).click();
}

test('tells about a finished download inside the app while it is on screen', async ({
	page,
	daemon
}) => {
	await fakeNotifications(page);
	const fake = await fakeProgress(page);
	await daemon.addTorrent('a.iso');
	await turnOnMessages(page);
	await expect(row(page)).toContainText('50%');
	fake.isComplete = true;
	await expect(page.getByText('“a.iso” is complete')).toBeVisible();
	await page.getByRole('button', { name: 'Show', exact: true }).click();
	await expect(row(page).locator('[aria-current=true]')).toBeVisible();
	expect(await page.evaluate('shown.length')).toBe(0);
});

test('notifies about a finished download while it is in the background', async ({
	page,
	daemon
}) => {
	await fakeNotifications(page);
	const fake = await fakeProgress(page);
	await daemon.addTorrent('a.iso');
	await turnOnMessages(page);
	await expect(row(page)).toContainText('50%');
	await page.evaluate(() => {
		Object.defineProperty(document, 'visibilityState', { value: 'hidden' });
	});
	fake.isComplete = true;
	await expect
		.poll(() => page.evaluate('shown.map(({ body }) => body)'))
		.toEqual(['“a.iso” is complete']);
	await page.evaluate('shown[0].onclick()');
	await expect(row(page).locator('[aria-current=true]')).toBeVisible();
});

test('explains what needs a secure address', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(window, 'isSecureContext', { value: false });
	});
	await openAnew(page, '#/settings/browser');
	await expect(page.getByText('Shown inside the app only.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Set up' })).toBeDisabled();
});

test('opens a magnet link that the browser passes on', async ({ page }) => {
	const magnet = `magnet:?xt=urn:btih:${'a'.repeat(40)}&dn=some+name%20here`;
	await openAnew(page, `#/?add=${encodeURIComponent(magnet)}`);
	await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Magnet links' })).toHaveValue(
		magnet
	);
	await expect(page).toHaveURL(/#\/$/);
	await page.keyboard.press('Escape');
	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('keeps the page light with 3,000 files', async ({ page, daemon }) => {
	await daemon.addTorrent('big', {
		files: Array.from({ length: 3000 }, (_, i) => `file ${String(i).padStart(4, '0')}`)
	});
	await row(page).getByText('big').click();
	await page.getByRole('tab', { name: 'Files' }).click();
	const files = page.getByRole('list', { name: 'Files' }).getByRole('listitem');
	await expect(files.first()).toContainText('big');
	expect(await files.count()).toBeLessThan(40);

	await page.getByRole('tabpanel').evaluate((panel) => panel.scrollTo(0, panel.scrollHeight));
	await expect(files.last()).toContainText('file 2999');
	await expect(files.last()).toBeInViewport();
	expect(await files.count()).toBeLessThan(40);
});

test('resizes the details, and keeps the end of long file names', async ({ page, daemon }) => {
	await page.setViewportSize({ width: 1400, height: 800 });
	const name = `${'A series with a very long name '.repeat(4)}S01E04.mkv`;
	await daemon.addTorrent('show', { files: [name] });
	await row(page).getByText('show').click();
	await page.getByRole('tab', { name: 'Files' }).click();
	await expect(page.getByText('S01E04.mkv').last()).toBeInViewport({ ratio: 1 });

	const pane = page.getByRole('complementary', { name: 'Details' });
	const width = async () => Math.round((await pane.boundingBox())?.width ?? 0);
	const handle = page.getByRole('separator', { name: 'Width of the details' });
	const usual = await width();
	const { x, y } = (await handle.boundingBox()) ?? { x: 0, y: 0 };
	await page.mouse.move(x + 6, y + 300);
	await page.mouse.down();
	await page.mouse.move(x - 194, y + 300, { steps: 5 });
	await page.mouse.up();
	expect(await width()).toBe(usual + 200);
	await page.reload();
	await expect.poll(width).toBe(usual + 200);

	await handle.press('End');
	await expect(handle).toHaveAttribute('aria-valuenow', '740');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('All torrents');
	expect(
		await page.getByRole('heading', { level: 1 }).evaluate((h) => h.scrollWidth <= h.clientWidth)
	).toBe(true);
	await handle.dblclick();
	expect(await width()).toBe(usual);
});

test('closes the sheet on a phone by pulling it down', async ({ page, daemon }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await daemon.addTorrent('a.iso');
	await row(page).getByText('a.iso').click();
	const sheet = page.getByRole('dialog', { name: 'Details' });
	await sheet.evaluate((element) =>
		Promise.all(element.getAnimations().map((animation) => animation.finished))
	);
	const top = async () => (await sheet.boundingBox())?.y ?? 0;
	const y = await top();
	const pull = async (distance: number) => {
		await page.mouse.move(195, y + 12);
		await page.mouse.down();
		await page.mouse.move(195, y + 12 + distance, { steps: 5 });
		await page.mouse.up();
	};
	await pull(60);
	await expect(sheet).toBeVisible();
	await expect.poll(top).toBe(y);
	await pull(200);
	await expect(sheet).toHaveCount(0);
});
