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
			rewrite: () => `${daemonPath}/rpc`
		}
	};
}
