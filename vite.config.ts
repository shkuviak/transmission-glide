import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { daemonProxy } from './daemon-proxy.ts';
import { denyFraming } from './deny-framing.ts';

export default defineConfig(({ mode }) => {
	const daemonUrl = process.env.DAEMON_URL ?? loadEnv(mode, process.cwd(), 'DAEMON_').DAEMON_URL;
	// The browser only talks to this server, which forwards API calls (docs/adr/0001).
	const proxy = daemonUrl ? daemonProxy(daemonUrl) : undefined;

	return {
		plugins: [
			denyFraming(),
			tailwindcss(),
			sveltekit({
				compilerOptions: {
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},
				adapter: adapter(),
				// The daemon returns 404 for anything but real files (docs/adr/0004).
				router: { type: 'hash' },
				// One self-contained page: it works from any path the daemon serves it at, and the
				// daemon's 24-hour caching can never mix files from two versions.
				output: { bundleStrategy: 'inline' }
			})
		],
		server: { proxy },
		preview: { proxy },
		test: { include: ['src/**/*.test.ts', '*.test.ts'], environment: 'jsdom' },
		// Vitest otherwise resolves Svelte to its server build, where runes are inert.
		resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined
	};
});
