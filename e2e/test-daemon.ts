import { createHash, randomBytes } from 'node:crypto';

/** The disposable containers from compose.yaml. Tests must never talk to anything else. */
export const LOCAL_DAEMON_URL = 'http://127.0.0.1:19090';
/** One for each worker, so that tests can run at the same time. */
export const WORKERS = 8;
const urlsFrom = (port: number) =>
	Array.from({ length: WORKERS }, (_, i) => `http://127.0.0.1:${port + i}`);
/** The daemons that serve the app themselves, by the name of their service in compose.yaml. */
export const SERVED_DAEMON_URLS = { served: urlsFrom(19091), old: urlsFrom(19101) };
export type ServedBy = keyof typeof SERVED_DAEMON_URLS;

/** Prepares and inspects a daemon behind the app's back. */
export class TestDaemon {
	readonly #url: string;
	#sessionId = '';

	constructor(url: string) {
		this.#url = url;
	}

	async rpc(method: string, args: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
		let response = await this.#post(method, args);
		if (response.status === 409) {
			this.#sessionId = response.headers.get('X-Transmission-Session-Id') ?? '';
			response = await this.#post(method, args);
		}
		const body = await response.json();
		if (body.result !== 'success') throw new Error(`${method}: ${body.result}`);
		return body.arguments;
	}

	async removeAllTorrents(): Promise<void> {
		const { torrents } = await this.rpc('torrent-get', { fields: ['hashString'] });
		const ids = (torrents as { hashString: string }[]).map((torrent) => torrent.hashString);
		if (ids.length > 0) await this.rpc('torrent-remove', { ids, 'delete-local-data': true });
	}

	/** Adds a stopped torrent whose data exists nowhere, so it never transfers anything. */
	async addTorrent(
		name: string,
		{ files, ...options }: Record<string, unknown> & { files?: readonly string[] } = {}
	): Promise<string> {
		const metainfo = createMetainfo(name, files).toString('base64');
		const result = await this.rpc('torrent-add', { metainfo, paused: true, ...options });
		return (result['torrent-added'] as { hashString: string }).hashString;
	}

	async names(): Promise<string[]> {
		const { torrents } = await this.rpc('torrent-get', { fields: ['name'] });
		return (torrents as { name: string }[]).map((torrent) => torrent.name).sort();
	}

	async settings(...fields: string[]): Promise<Record<string, unknown>> {
		return this.rpc('session-get', { fields });
	}

	/** The wire's status number: 0 is stopped, 4 is downloading. */
	async statusOf(id: string): Promise<unknown> {
		return (await this.fieldsOf(id, 'status')).status;
	}

	async fieldsOf(id: string, ...fields: string[]): Promise<Record<string, unknown>> {
		const { torrents } = await this.rpc('torrent-get', { ids: [id], fields });
		return (torrents as Record<string, unknown>[])[0] ?? {};
	}

	#post(method: string, args: Record<string, unknown>): Promise<Response> {
		return fetch(`${this.#url}/transmission/rpc`, {
			method: 'POST',
			headers: { 'X-Transmission-Session-Id': this.#sessionId },
			body: JSON.stringify({ method, arguments: args })
		});
	}
}

/** A torrent of one 5 MB file, or of a folder with 1 MB files at the given paths. */
export function createMetainfo(name: string, files?: readonly string[]): Buffer {
	const pieceLength = 1 << 20;
	const fileSize = files ? 1_000_000 : 5_000_000;
	const size = fileSize * (files?.length ?? 1);
	const pieces = Buffer.concat(
		Array.from({ length: Math.ceil(size / pieceLength) }, () =>
			createHash('sha1').update(randomBytes(8)).digest()
		)
	);
	const text = (value: string) => `${Buffer.byteLength(value)}:${value}`;
	const content = files
		? `5:filesl${files
				.map((path) => `d6:lengthi${fileSize}e4:pathl${path.split('/').map(text).join('')}ee`)
				.join('')}e`
		: `6:lengthi${fileSize}e`;
	return Buffer.concat([
		Buffer.from(
			`d8:announce${text('http://127.0.0.1:1/announce')}4:infod${content}` +
				`4:name${text(name)}12:piece lengthi${pieceLength}e6:pieces${pieces.length}:`
		),
		pieces,
		Buffer.from('7:privatei1eee')
	]);
}
