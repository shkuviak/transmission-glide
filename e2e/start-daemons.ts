import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LOCAL_DAEMON_URL, SERVED_DAEMON_URLS, TestDaemon } from './test-daemon';

const compose = (...args: string[]) =>
	execFileSync(
		'docker',
		['compose', '-f', fileURLToPath(new URL('compose.yaml', import.meta.url)), ...args],
		{ stdio: ['ignore', 'ignore', 'pipe'] }
	);

export default async function startDaemons(): Promise<() => void> {
	compose('up', '--detach', '--force-recreate');
	// A copy, so that rebuilding during a test run does not pull the app from under the tests.
	const build = fileURLToPath(new URL('../build/.', import.meta.url));
	for (const index of SERVED_DAEMON_URLS.keys()) compose('cp', build, `served-${index}:/web`);
	await Promise.all([LOCAL_DAEMON_URL, ...SERVED_DAEMON_URLS].map(waitUntilReady));
	return () => compose('down', '--volumes');
}

async function waitUntilReady(url: string): Promise<void> {
	const daemon = new TestDaemon(url);
	const deadline = Date.now() + 60_000;
	for (;;) {
		try {
			await daemon.rpc('session-get', { fields: ['version'] });
			return;
		} catch (error) {
			if (Date.now() > deadline) throw error;
			await new Promise((resolve) => setTimeout(resolve, 300));
		}
	}
}
