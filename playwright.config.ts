import { defineConfig, devices } from '@playwright/test';
import type { ProjectOptions } from './e2e/fixtures';
import { DAEMON_URLS } from './e2e/test-daemon';

const LOCAL_URL = 'http://localhost:14173';

// The same tests run against both ways of serving the app (docs/adr/0001).
export default defineConfig<ProjectOptions>({
	testDir: 'e2e',
	globalSetup: './e2e/start-daemons.ts',
	// One worker per project: tests of the same project share a daemon.
	workers: 2,
	fullyParallel: false,
	forbidOnly: true,
	use: { ...devices['Desktop Chrome'], channel: 'chrome', trace: 'retain-on-failure' },
	projects: [
		{ name: 'local server', use: { baseURL: `${LOCAL_URL}/`, daemonUrl: DAEMON_URLS.local } },
		{
			name: 'served by the daemon',
			use: { baseURL: `${DAEMON_URLS.served}/transmission/web/`, daemonUrl: DAEMON_URLS.served }
		}
	],
	webServer: {
		// The lock would stop the tests while `pnpm start` is running.
		command: 'pnpm vite preview --port 14173 --strictPort --bypass-lock',
		url: LOCAL_URL,
		// Set here so that a developer's .env can never point the tests at a real daemon.
		env: { DAEMON_URL: DAEMON_URLS.local }
	}
});
