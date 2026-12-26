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
	for (const [name, urls] of Object.entries(SERVED_DAEMON_URLS)) {
		for (const index of urls.keys()) compose('cp', build, `${name}-${index}:/web`);
	}
	const urls = [LOCAL_DAEMON_URL, ...Object.values(SERVED_DAEMON_URLS).flat()];
	await Promise.all(urls.map(waitUntilReady));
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
