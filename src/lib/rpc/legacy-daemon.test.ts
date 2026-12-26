import { beforeEach, describe, expect, it } from 'vitest';
import { createLegacyDaemon } from './legacy-daemon';
import type { WireTorrent } from './legacy-torrent';

const wire = (id: number, overrides: Partial<WireTorrent> = {}): WireTorrent => ({
	id,
	hashString: `hash-${id}`,
	name: `torrent ${id}`,
	status: 4,
	error: 0,
	errorString: '',
	sizeWhenDone: 1000,
	leftUntilDone: 250,
	percentDone: 0.75,
	recheckProgress: 0,
	metadataPercentComplete: 1,
	rateDownload: 10,
	rateUpload: 0,
	uploadRatio: 0.5,
	eta: 25,
	labels: ['linux'],
	trackers: [{ sitename: 'debian' }, { sitename: 'debian' }],
	downloadDir: '/downloads',
	addedDate: 1_700_000_000,
	queuePosition: 0,
	...overrides
});

const table = (...rows: WireTorrent[]) => [
	Object.keys(wire(0)),
	...rows.map((row) => Object.values(row))
];

interface Request {
	method: string;
	arguments: Record<string, unknown>;
}

let requests: Request[];
let answers: { args?: unknown; result?: string; session?: string }[];
let clock: number;

beforeEach(() => {
	requests = [];
	answers = [];
	clock = 1_000_000;
});

function setup() {
	let sessionId = 's1';
	return createLegacyDaemon(
		{
			get sessionId() {
				return sessionId;
			},
			async send(message) {
				requests.push(message as Request);
				const answer = answers.shift() ?? {};
				sessionId = answer.session ?? sessionId;
				return { result: answer.result ?? 'success', arguments: answer.args ?? {} };
			}
		},
		() => clock
	);
}

describe('mapping', () => {
	it('translates a wire torrent into our terms', async () => {
		answers = [{ args: { torrents: table(wire(1)) } }];
		const [torrent] = await setup().getTorrents(['hash-1']);
		expect(torrent).toMatchObject({
			id: 'hash-1',
			state: 'downloading',
			error: null,
			downloadedSize: 750,
			secondsLeft: 25,
			trackers: ['debian'],
			addedAt: new Date('2023-11-14T22:13:20Z')
		});
	});

	it('treats negative numbers as missing or infinite', async () => {
		const rows = table(wire(1, { eta: -1, uploadRatio: -1 }), wire(2, { uploadRatio: -2 }));
		answers = [{ args: { torrents: rows } }];
		const [first, second] = await setup().getTorrents(['hash-1', 'hash-2']);
		expect(first).toMatchObject({ secondsLeft: null, ratio: null });
		expect(second?.ratio).toBe(Infinity);
	});

	it('keeps the state of a torrent that has an error', async () => {
		const rows = table(wire(1, { status: 6, error: 2, errorString: 'unregistered' }));
		answers = [{ args: { torrents: rows } }];
		const [torrent] = await setup().getTorrents(['hash-1']);
		expect(torrent).toMatchObject({ state: 'seeding', error: 'unregistered' });
	});
});

describe('syncTorrents', () => {
	it('starts with a full list, then asks for changes only', async () => {
		answers = [
			{ args: { torrents: table(wire(1), wire(2)) } },
			{ args: { torrents: table(wire(1)), removed: [2, 99] } }
		];
		const daemon = setup();
		expect(await daemon.syncTorrents()).toMatchObject({ kind: 'full' });
		clock += 2000;
		expect(await daemon.syncTorrents()).toMatchObject({ kind: 'delta', removed: ['hash-2'] });
		expect(requests.at(-1)?.arguments.ids).toBe('recently-active');
	});

	it('does a full sync after a gap longer than the daemon remembers', async () => {
		answers = [{ args: { torrents: table() } }, { args: { torrents: table() } }];
		const daemon = setup();
		await daemon.syncTorrents();
		clock += 50_000;
		expect(await daemon.syncTorrents()).toMatchObject({ kind: 'full' });
	});

	it('discards a delta that spans a daemon restart', async () => {
		answers = [
			{ args: { torrents: table(wire(1)) } },
			{ args: { torrents: table(), removed: [1] }, session: 's2' },
			{ args: { torrents: table(wire(1)) } }
		];
		const daemon = setup();
		await daemon.syncTorrents();
		expect(await daemon.syncTorrents()).toMatchObject({
			kind: 'full',
			torrents: [{ id: 'hash-1' }]
		});
	});

	it('keeps a torrent that was removed and added again', async () => {
		answers = [
			{ args: { torrents: table(wire(1)) } },
			{ args: { torrents: table(wire(5, { hashString: 'hash-1' })), removed: [1] } }
		];
		const daemon = setup();
		await daemon.syncTorrents();
		expect(await daemon.syncTorrents()).toMatchObject({ removed: [] });
	});
});

describe('actions', () => {
	it('names the torrents by hash', async () => {
		await setup().stop(['hash-1']);
		expect(requests).toEqual([{ method: 'torrent-stop', arguments: { ids: ['hash-1'] } }]);
	});

	it('never sends an empty list, which could mean every torrent', async () => {
		const daemon = setup();
		await daemon.start([]);
		await daemon.stop([]);
		expect(await daemon.getTorrents([])).toEqual([]);
		expect(requests).toEqual([]);
	});

	it('adds a file with its options and reports duplicates', async () => {
		answers = [{ args: { 'torrent-duplicate': { id: 3, hashString: 'hash-3', name: 'debian' } } }];
		const result = await setup().add(
			{ kind: 'file', content: new Uint8Array([104, 105]), unwanted: [1] },
			{ folder: '/iso', labels: ['linux'], priority: 'high', start: false }
		);
		expect(result).toEqual({ id: 'hash-3', name: 'debian', isDuplicate: true });
		expect(requests).toEqual([
			{
				method: 'torrent-add',
				arguments: {
					metainfo: 'aGk=',
					'files-unwanted': [1],
					'download-dir': '/iso',
					labels: ['linux'],
					bandwidthPriority: 1,
					paused: true
				}
			}
		]);
	});

	it('deletes files only when asked', async () => {
		const daemon = setup();
		await daemon.remove(['a'], { deleteFiles: false });
		await daemon.remove(['b'], { deleteFiles: true });
		await daemon.remove([], { deleteFiles: true });
		expect(requests.map((request) => request.arguments)).toEqual([
			{ ids: ['a'], 'delete-local-data': false },
			{ ids: ['b'], 'delete-local-data': true }
		]);
	});

	it('passes on the reason for a refusal', async () => {
		answers = [{ result: 'no such torrent' }];
		await expect(setup().start(['x'])).rejects.toMatchObject({
			kind: 'rejected',
			message: 'no such torrent'
		});
	});
});
