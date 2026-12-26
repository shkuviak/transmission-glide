import { defineConfig, devices } from '@playwright/test';
import type { ProjectOptions } from './e2e/fixtures';
import { LOCAL_DAEMON_URL, WORKERS } from './e2e/test-daemon';

const CHROME = { ...devices['Desktop Chrome'], channel: 'chrome' };
const LOCAL_SERVER = 'http://localhost:14173/';

export default defineConfig<ProjectOptions>({
	testDir: 'e2e',
	globalSetup: './e2e/start-daemons.ts',
	workers: WORKERS,
	forbidOnly: true,
	use: { trace: 'retain-on-failure' },
	// Both ways of serving the app (docs/adr/0001). The local server only differs in how it reaches
	// the daemon, so it runs the basic tests.
	projects: [
		{
			name: 'local server',
			testMatch: 'foundation.test.ts',
			// These tests share one daemon.
			fullyParallel: false,
			use: { ...CHROME, localServer: LOCAL_SERVER }
		},
		{ name: 'served by the daemon', fullyParallel: true, use: CHROME },
		{
			name: 'served by an old daemon',
			fullyParallel: true,
			use: { ...CHROME, servedBy: 'old' }
		},
		// Not part of `pnpm check`, because Playwright has to download these: `pnpm test:browsers`.
		...(process.env.OTHER_BROWSERS
			? [
					{ name: 'firefox', fullyParallel: true, use: devices['Desktop Firefox'] },
					{ name: 'webkit', fullyParallel: true, use: devices['Desktop Safari'] }
				]
			: [])
	],
	webServer: {
		// The lock would stop the tests while `pnpm start` is running.
		command: 'pnpm vite preview --port 14173 --strictPort --bypass-lock',
		url: LOCAL_SERVER,
		// Set here so that a developer's .env can never point the tests at a real daemon.
		env: { DAEMON_URL: LOCAL_DAEMON_URL }
	}
});
