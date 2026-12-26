import { expect, it } from 'vitest';
import { rpcUrlFor } from './app';

it.each([
	['/transmission/web/', '/transmission/rpc'],
	['/transmission/web/index.html', '/transmission/rpc'],
	['/seedbox/web/', '/seedbox/rpc'],
	['/', '/transmission/rpc']
])('finds the API for an app loaded from %s', (pathname, url) => {
	expect(rpcUrlFor(pathname)).toBe(url);
});
