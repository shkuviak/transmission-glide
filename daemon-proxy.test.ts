import { expect, it } from 'vitest';
import { daemonProxy } from './daemon-proxy';

it.each([
	['http://nas:9091', '/transmission/rpc'],
	['http://nas:9091/', '/transmission/rpc'],
	['http://nas:9091/transmission', '/transmission/rpc'],
	['http://nas:9091/transmission/', '/transmission/rpc'],
	['http://nas:9091/transmission/web/', '/transmission/rpc'],
	['http://nas:9091/transmission/web/index.html', '/transmission/rpc'],
	['http://nas:9091/transmission/rpc', '/transmission/rpc'],
	['http://nas:9091/seedbox/web/', '/seedbox/rpc']
])('finds the API of %s', (address, path) => {
	const proxy = daemonProxy(address)['/transmission/rpc'];
	expect(proxy?.target).toBe('http://nas:9091');
	expect(proxy?.rewrite?.('/transmission/rpc')).toBe(path);
});
