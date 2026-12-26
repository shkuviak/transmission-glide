import { test as base } from '@playwright/test';
import { LOCAL_DAEMON_URL, SERVED_DAEMON_URLS, TestDaemon, type ServedBy } from './test-daemon';

export { expect } from '@playwright/test';

export interface ProjectOptions {
	/** Address of a local web server, or empty when the daemon itself serves the app. */
	localServer: string;
	/** Which daemons serve the app otherwise. */
	servedBy: ServedBy;
}

/** Gives each test an empty daemon, and opens the app that is connected to it. */
export const test = base.extend<ProjectOptions & { daemonUrl: string; daemon: TestDaemon }>({
	localServer: ['', { option: true }],
	servedBy: ['served', { option: true }],
	daemonUrl: async ({ localServer, servedBy }, use, { parallelIndex }) => {
		const served = SERVED_DAEMON_URLS[servedBy][parallelIndex] as string;
		await use(localServer ? LOCAL_DAEMON_URL : served);
	},
	baseURL: async ({ localServer, daemonUrl }, use) => {
		await use(localServer || `${daemonUrl}/transmission/web/`);
	},
	daemon: async ({ daemonUrl }, use) => {
		const daemon = new TestDaemon(daemonUrl);
		await daemon.removeAllTorrents();
		await use(daemon);
	},
	page: async ({ page, daemon: _emptied }, use) => {
		const errors: Error[] = [];
		page.on('pageerror', (error) => errors.push(error));
		await page.goto('');
		await use(page);
		if (errors.length > 0) throw errors[0];
	}
});
