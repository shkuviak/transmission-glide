import type { TorrentId } from '../domain/torrent';
import { toBase64 } from './base64';
import type { Daemon, TorrentSync } from './daemon';
import { DaemonError } from './errors';
import {
	FACTS_FIELDS,
	FILES_FIELDS,
	OPTIONS_FIELDS,
	PEERS_FIELDS,
	toFacts,
	toFiles,
	toOptions,
	toPeers,
	toTrackers,
	toWireOptions,
	toWirePriority,
	TRACKERS_FIELDS,
	type WireFacts,
	type WireFiles,
	type WireOptions,
	type WirePeers,
	type WireTrackers
} from './legacy-details';
import {
	SETTINGS_FIELDS,
	toGroup,
	toSettings,
	toStatistics,
	toWireGroup,
	toWireSettings,
	type WireGroup,
	type WireStatistics
} from './legacy-settings';
import { toTorrent, WIRE_FIELDS, type WireTorrent } from './legacy-torrent';
import type { Transport } from './transport';

/** The Daemon forgets what changed after 60 s; stay well inside that. */
const DELTA_WINDOW_MS = 45_000;
/** Refetch everything now and then, in case a delta was ever missed. */
const FULL_SYNC_INTERVAL_MS = 5 * 60_000;
/** For requests that make the Daemon download something before it answers. */
const DOWNLOAD_TIMEOUT_MS = 120_000;

/** Speaks the protocol of Transmission 4.0, which 4.1 still accepts (docs/adr/0002). */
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

	async function getFields<Wire>(
		ids: readonly TorrentId[],
		fields: readonly (keyof Wire)[]
	): Promise<Wire[]> {
		if (ids.length === 0) return [];
		const { torrents } = await call('torrent-get', { ids, fields });
		if (!Array.isArray(torrents)) {
			throw new DaemonError('protocol', 'The daemon sent an unexpected torrent list.');
		}
		return torrents as Wire[];
	}

	async function getFieldsOfOne<Wire>(
		id: TorrentId,
		fields: readonly (keyof Wire)[]
	): Promise<Wire> {
		const [wire] = await getFields<Wire>([id], fields);
		if (!wire) throw new DaemonError('rejected', 'The daemon no longer has this torrent.');
		return wire;
	}

	/** Leaving `ids` out means "every torrent", so an empty list must never reach the wire. */
	async function callFor(
		method: string,
		ids: readonly TorrentId[],
		args: Record<string, unknown> = {}
	): Promise<void> {
		if (ids.length > 0) await call(method, { ids, ...args });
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

		async getVersion() {
			const result = await call('session-get', { fields: ['version'] });
			// "4.0.5 (a6fe2a64aa)"
			return String(result.version).replace(/ .*/, '');
		},

		getSettings: async () => toSettings(await call('session-get', { fields: SETTINGS_FIELDS })),
		async changeSettings(change) {
			await call('session-set', toWireSettings(change));
		},

		async getStatistics() {
			return toStatistics((await call('session-stats')) as unknown as WireStatistics);
		},

		async getGroups() {
			return ((await call('group-get')).group as WireGroup[]).map(toGroup);
		},
		async setGroup(group) {
			await call('group-set', { ...toWireGroup(group) });
		},

		async isPortOpen() {
			const result = await call('port-test', {}, { timeoutMs: DOWNLOAD_TIMEOUT_MS });
			return result['port-is-open'] === true;
		},
		async updateBlocklist() {
			const result = await call('blocklist-update', {}, { timeoutMs: DOWNLOAD_TIMEOUT_MS });
			return Number(result['blocklist-size']);
		},

		async getFreeSpace(folder) {
			const result = await call('free-space', { path: folder });
			return Number(result['size-bytes']);
		},

		start: (ids) => callFor('torrent-start', ids),
		stop: (ids) => callFor('torrent-stop', ids),
		verify: (ids) => callFor('torrent-verify', ids),
		reannounce: (ids) => callFor('torrent-reannounce', ids),
		remove: (ids, { deleteFiles }) =>
			callFor('torrent-remove', ids, { 'delete-local-data': deleteFiles }),
		moveInQueue: (ids, to) => callFor(`queue-move-${to}`, ids),
		setLabels: (ids, labels) => callFor('torrent-set', ids, { labels }),
		move: (ids, folder, { moveFiles }) =>
			callFor('torrent-set-location', ids, { location: folder, move: moveFiles }),

		async rename(id, path, name) {
			try {
				await call('torrent-rename-path', { ids: [id], path, name });
			} catch (error) {
				// The Daemon has one answer for every name it does not accept.
				if (error instanceof DaemonError && error.message === 'Invalid argument') {
					throw new DaemonError('rejected', 'This name is not possible or already in use.');
				}
				throw error;
			}
		},

		getFacts: async (id) => toFacts(await getFieldsOfOne<WireFacts>(id, FACTS_FIELDS)),
		getFiles: async (id) => toFiles(await getFieldsOfOne<WireFiles>(id, FILES_FIELDS)),
		getPeers: async (id) => toPeers(await getFieldsOfOne<WirePeers>(id, PEERS_FIELDS)),
		getTrackers: async (id) => toTrackers(await getFieldsOfOne<WireTrackers>(id, TRACKERS_FIELDS)),

		async changeFiles(id, indexes, { wanted, priority }) {
			// An empty list would mean "every file".
			if (indexes.length === 0) return;
			await call('torrent-set', {
				ids: [id],
				...(wanted !== undefined && { [wanted ? 'files-wanted' : 'files-unwanted']: indexes }),
				...(priority !== undefined && { [`priority-${priority}`]: indexes })
			});
		},

		async getTrackerList(id) {
			const fields = ['trackerList'] as const;
			return (await getFieldsOfOne<{ trackerList: string }>(id, fields)).trackerList;
		},
		setTrackerList: (id, list) => callFor('torrent-set', [id], { trackerList: list }),

		getOptions: async (ids) => (await getFields<WireOptions>(ids, OPTIONS_FIELDS)).map(toOptions),
		setOptions: (ids, change) => callFor('torrent-set', ids, { ...toWireOptions(change) }),

		async getMagnetLinks(ids) {
			const torrents = await getFields<{ magnetLink: string }>(ids, ['magnetLink']);
			return torrents.map((torrent) => torrent.magnetLink);
		},

		async add(source, { folder, labels, priority, start }) {
			const result = await call(
				'torrent-add',
				{
					...(source.kind === 'link'
						? { filename: source.url }
						: {
								metainfo: toBase64(source.content),
								...(source.unwanted.length > 0 && { 'files-unwanted': source.unwanted })
							}),
					'download-dir': folder,
					labels,
					bandwidthPriority: toWirePriority(priority),
					paused: !start
				},
				{ timeoutMs: DOWNLOAD_TIMEOUT_MS }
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
