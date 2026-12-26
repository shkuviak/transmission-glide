import { test as base } from '@playwright/test';
import { TestDaemon } from './test-daemon';

export { expect } from '@playwright/test';

export interface ProjectOptions {
	daemonUrl: string;
}

/** Gives each test an empty daemon: the one its project's app is connected to. */
export const test = base.extend<ProjectOptions & { daemon: TestDaemon }>({
	daemonUrl: ['', { option: true }],
	daemon: async ({ daemonUrl }, use) => {
		const daemon = new TestDaemon(daemonUrl);
		await daemon.removeAllTorrents();
		await use(daemon);
	}
});
