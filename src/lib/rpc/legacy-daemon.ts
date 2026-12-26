import type { TorrentId } from '../domain/torrent';
import type { Priority } from '../domain/torrent-source';
import { toBase64 } from './base64';
import type { Daemon, TorrentSync } from './daemon';
import { DaemonError } from './errors';
import { toTorrent, WIRE_FIELDS, type WireTorrent } from './legacy-torrent';
import type { Transport } from './transport';

/** The Daemon forgets what changed after 60 s; stay well inside that. */
const DELTA_WINDOW_MS = 45_000;
/** Refetch everything now and then, in case a delta was ever missed. */
const FULL_SYNC_INTERVAL_MS = 5 * 60_000;
/** The Daemon downloads a linked .torrent file before it answers. */
const ADD_TIMEOUT_MS = 120_000;

const PRIORITIES: Record<Priority, number> = { low: -1, normal: 0, high: 1 };

/** Speaks the protocol of Transmission 4.0.x, which 4.1 deprecates (docs/adr/0002). */
export function createLegacyDaemon(transport: Transport, now: () => number = Date.now): Daemon {
	/** Removals are reported by numeric id only, and those are reassigned when the Daemon restarts. */
	let hashes = new Map<number, TorrentId>();
	let lastSync = -Infinity;
	let lastFullSync = -Infinity;
	let syncedSession: string | null = null;

	async function call(
		method: string,
		args: Record<string, unknown> = {},
		options?: { timeoutMs: number }
	): Promise<Record<string, unknown>> {
		const response = await transport.send({ method, arguments: args }, options);
		if (!isRecord(response) || typeof response.result !== 'string') {
			throw new DaemonError('protocol', 'The daemon sent an unexpected answer.');
		}
		if (response.result !== 'success') throw new DaemonError('rejected', response.result);
		return isRecord(response.arguments) ? response.arguments : {};
	}

	async function fetchTorrents(ids?: readonly TorrentId[] | 'recently-active') {
		const result = await call('torrent-get', {
			fields: WIRE_FIELDS,
			format: 'table',
			...(ids && { ids })
		});
		return {
			rows: readTable(result.torrents),
			removedIds: (result.removed ?? []) as number[]
		};
	}

	async function fullSync(startedAt: number): Promise<TorrentSync> {
		const { rows } = await fetchTorrents();
		hashes = new Map(rows.map((row) => [row.id, row.hashString]));
		lastSync = lastFullSync = startedAt;
		syncedSession = transport.sessionId;
		return { kind: 'full', torrents: rows.map(toTorrent) };
	}

	return {
		async syncTorrents({ full = false } = {}) {
			const startedAt = now();
			const deltaIsSafe =
				startedAt - lastSync < DELTA_WINDOW_MS && startedAt - lastFullSync < FULL_SYNC_INTERVAL_MS;
			if (full || !deltaIsSafe) return fullSync(startedAt);

			const { rows, removedIds } = await fetchTorrents('recently-active');
			// The Daemon may have restarted before this call, which makes our numeric ids wrong.
			if (transport.sessionId !== syncedSession) return fullSync(startedAt);
			lastSync = startedAt;

			// A torrent removed and added again gets a new number but keeps its hash.
			const present = new Set(rows.map((row) => row.hashString));
			const removed: TorrentId[] = [];
			for (const id of removedIds) {
				const hash = hashes.get(id);
				if (hash !== undefined && !present.has(hash)) removed.push(hash);
				hashes.delete(id);
			}
			for (const row of rows) hashes.set(row.id, row.hashString);
			return { kind: 'delta', updated: rows.map(toTorrent), removed };
		},

		async getTorrents(ids) {
			if (ids.length === 0) return [];
			return (await fetchTorrents(ids)).rows.map(toTorrent);
		},

		async getInfo() {
			const result = await call('session-get', { fields: ['version', 'download-dir'] });
			return {
				// "4.0.5 (a6fe2a64aa)"
				version: String(result.version).replace(/ .*/, ''),
				downloadFolder: String(result['download-dir'])
			};
		},

		async getFreeSpace(folder) {
			const result = await call('free-space', { path: folder });
			return Number(result['size-bytes']);
		},

		// Leaving `ids` out means "every torrent", so an empty list must never reach the wire.
		async start(ids) {
			if (ids.length > 0) await call('torrent-start', { ids });
		},

		async stop(ids) {
			if (ids.length > 0) await call('torrent-stop', { ids });
		},

		async remove(ids, { deleteFiles }) {
			if (ids.length === 0) return;
			await call('torrent-remove', { ids, 'delete-local-data': deleteFiles });
		},

		async add(source, { folder, labels, priority, start }) {
			const result = await call(
				'torrent-add',
				{
					...(source.kind === 'link'
						? { filename: source.url }
						: { metainfo: toBase64(source.content), 'files-unwanted': source.unwanted }),
					'download-dir': folder,
					labels,
					bandwidthPriority: PRIORITIES[priority],
					paused: !start
				},
				{ timeoutMs: ADD_TIMEOUT_MS }
			);
			const duplicate = result['torrent-duplicate'];
			const torrent = duplicate ?? result['torrent-added'];
			if (!isRecord(torrent)) {
				throw new DaemonError('protocol', 'The daemon sent an unexpected answer.');
			}
			return {
				id: String(torrent.hashString),
				name: String(torrent.name),
				isDuplicate: duplicate !== undefined
			};
		}
	};
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The compact format: a row of field names, then one row of values per torrent. */
function readTable(table: unknown): WireTorrent[] {
	if (!Array.isArray(table)) {
		throw new DaemonError('protocol', 'The daemon sent an unexpected torrent list.');
	}
	const [keys, ...rows] = table as [string[]?, ...unknown[][]];
	if (!keys) return [];
	return rows.map(
		(row) => Object.fromEntries(keys.map((key, i) => [key, row[i]])) as unknown as WireTorrent
	);
}
