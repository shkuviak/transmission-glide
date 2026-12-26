import type { IncomingMessage } from 'node:http';
import type { ProxyOptions } from 'vite';

/**
 * Forwards the app's API calls to a daemon. Accepts whatever address people are likely to have at
 * hand: the bare host, the daemon's path, its web page or its API.
 */
export function daemonProxy(daemonUrl: string): Record<string, ProxyOptions> {
	const { origin, pathname } = new URL(daemonUrl);
	const daemonPath = pathname.replace(/\/(web(\/.*)?|rpc)?$/, '') || '/transmission';
	return {
		'/transmission/rpc': {
			target: origin,
			changeOrigin: true,
			rewrite: () => `${daemonPath}/rpc`,
			// False answers with 404 instead of forwarding.
			bypass: (request) => (isFromOtherSite(request) ? false : undefined),
			configure(proxy) {
				// Daemons before 4.1.3 let every website read their answers (CVE-2026-116748).
				proxy.on('proxyRes', ({ headers }) => {
					delete headers['access-control-allow-origin'];
					delete headers['access-control-expose-headers'];
				});
			}
		}
	};
}

/** Browsers name the calling site in every request that could change something. */
function isFromOtherSite({ headers }: IncomingMessage): boolean {
	const { origin, host } = headers;
	if (origin === undefined) return false;
	// "null", from a sandboxed frame for example, is not a URL.
	return !URL.canParse(origin) || new URL(origin).host !== host;
}
