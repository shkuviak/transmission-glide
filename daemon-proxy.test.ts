// @vitest-environment node
import { createServer as createHttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createServer } from 'vite';
import { expect, it, onTestFinished } from 'vitest';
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

/** A local web server in front of a daemon that, like 4.0.5, lets every website read its answers. */
async function startServer() {
	const received: string[] = [];
	const daemon = createHttpServer((request, response) => {
		received.push(`${request.method} ${request.url}`);
		response.writeHead(409, {
			'Access-Control-Allow-Origin': '*',
			'Access-Control-Expose-Headers': 'X-Transmission-Session-Id',
			'X-Transmission-Session-Id': 'secret'
		});
		response.end();
	});
	await new Promise<void>((resolve) => daemon.listen(0, '127.0.0.1', resolve));
	onTestFinished(() => void daemon.close());

	const { port } = daemon.address() as AddressInfo;
	const server = await createServer({
		configFile: false,
		logLevel: 'silent',
		optimizeDeps: { noDiscovery: true },
		server: {
			host: '127.0.0.1',
			port: 0,
			ws: false,
			proxy: daemonProxy(`http://127.0.0.1:${port}`)
		}
	});
	await server.listen();
	onTestFinished(() => server.close());
	const { port: serverPort } = server.httpServer?.address() as AddressInfo;
	const origin = `http://127.0.0.1:${serverPort}`;
	const send = (method: string, headers: HeadersInit) =>
		fetch(`${origin}/transmission/rpc`, { method, headers });
	return { origin, send, received };
}

it('forwards calls from the app, without letting other sites read the answer', async () => {
	const { origin, send, received } = await startServer();
	for (const headers of [new Headers({ Origin: origin }), new Headers()]) {
		const response = await send('POST', headers);
		expect(response.status).toBe(409);
		expect(response.headers.get('X-Transmission-Session-Id')).toBe('secret');
		expect(response.headers.get('Access-Control-Allow-Origin')).not.toBe('*');
		expect(response.headers.has('Access-Control-Expose-Headers')).toBe(false);
	}
	expect(received).toEqual(['POST /transmission/rpc', 'POST /transmission/rpc']);
});

it.each(['https://evil.example', 'http://localhost:1', 'null'])(
	'forwards nothing from %s',
	async (Origin) => {
		const { send, received } = await startServer();
		await send('OPTIONS', { Origin, 'Access-Control-Request-Method': 'POST' });
		const response = await send('POST', { Origin });
		expect(response.status).toBe(404);
		expect(response.headers.has('X-Transmission-Session-Id')).toBe(false);
		expect(received).toEqual([]);
	}
);
