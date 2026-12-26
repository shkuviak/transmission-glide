import { describe, expect, it, vi } from 'vitest';
import { createHttpTransport } from './transport';

const json = (body: unknown) => new Response(JSON.stringify(body));
const needsSession = (id: string) =>
	new Response('', { status: 409, headers: { 'X-Transmission-Session-Id': id } });

function setup(...responses: (Response | Error)[]) {
	const fetch = vi.fn<typeof globalThis.fetch>();
	for (const response of responses) {
		if (response instanceof Error) fetch.mockRejectedValueOnce(response);
		else fetch.mockResolvedValueOnce(response);
	}
	return { fetch, transport: createHttpTransport({ url: '/rpc', fetch }) };
}

describe('createHttpTransport', () => {
	it('adopts the session id from a 409, resends, and keeps using it', async () => {
		const { fetch, transport } = setup(needsSession('abc'), json({ n: 1 }), json({ n: 2 }));
		expect(await transport.send({ hello: 1 })).toEqual({ n: 1 });
		expect(await transport.send({})).toEqual({ n: 2 });
		expect(transport.sessionId).toBe('abc');
		expect(fetch).toHaveBeenCalledTimes(3);
		expect(fetch.mock.calls[1]?.[1]?.body).toBe('{"hello":1}');
		expect(fetch.mock.calls[2]?.[1]?.headers).toMatchObject({ 'X-Transmission-Session-Id': 'abc' });
	});

	it('gives up after a second 409 instead of looping', async () => {
		const { fetch, transport } = setup(needsSession('a'), needsSession('b'));
		await expect(transport.send({})).rejects.toMatchObject({ kind: 'unreachable' });
		expect(fetch).toHaveBeenCalledTimes(2);
	});

	it('sets a time limit only once the daemon has answered, so a password prompt can stay open', async () => {
		const { fetch, transport } = setup(json({}), json({}));
		await transport.send({});
		await transport.send({});
		expect(fetch.mock.calls[0]?.[1]?.signal).toBeNull();
		expect(fetch.mock.calls[1]?.[1]?.signal).toBeInstanceOf(AbortSignal);
	});

	it.each([
		[401, 'unauthorized'],
		[403, 'forbidden'],
		[404, 'unreachable'],
		[421, 'forbidden'],
		[502, 'unreachable']
	])('maps HTTP %d to %s', async (status, kind) => {
		const { transport } = setup(new Response('', { status }));
		await expect(transport.send({})).rejects.toMatchObject({ kind });
	});

	it('reports network failures and unreadable answers', async () => {
		const { transport } = setup(new TypeError('offline'), new Response('<html>'));
		await expect(transport.send({})).rejects.toMatchObject({ kind: 'unreachable' });
		await expect(transport.send({})).rejects.toMatchObject({ kind: 'protocol' });
	});
});
