import type { TorrentFacts } from '../domain/facts';
import type { FileChange, TorrentFile } from '../domain/files';
import type { TorrentOptions } from '../domain/options';
import type { Peer } from '../domain/peer';
import type { BandwidthGroup, DaemonSettings, QueueMove, Statistics } from '../domain/settings';
import type { Torrent, TorrentId } from '../domain/torrent';
import type { AddOptions, TorrentSource } from '../domain/torrent-source';
import type { Tracker } from '../domain/tracker';

/** Either the whole list, or what changed since the previous call. */
export type TorrentSync =
	| { readonly kind: 'full'; readonly torrents: readonly Torrent[] }
	| {
			readonly kind: 'delta';
			readonly updated: readonly Torrent[];
			readonly removed: readonly TorrentId[];
	  };

export interface AddResult {
	readonly id: TorrentId;
	readonly name: string;
	/** The Daemon already had this Torrent, and left it unchanged. */
	readonly isDuplicate: boolean;
}

/** Everything the app can ask of a Daemon, in our own terms. One implementation per protocol. */
export interface Daemon {
	/** Decides by itself whether a delta is safe; pass `full` to insist on the whole list. */
	syncTorrents(options?: { full?: boolean }): Promise<TorrentSync>;
	getTorrents(ids: readonly TorrentId[]): Promise<readonly Torrent[]>;
	getVersion(): Promise<string>;
	/** Bytes available in a folder on the Daemon's machine. */
	getFreeSpace(folder: string): Promise<number>;
	start(ids: readonly TorrentId[]): Promise<void>;
	stop(ids: readonly TorrentId[]): Promise<void>;
	add(source: TorrentSource, options: AddOptions): Promise<AddResult>;
	remove(ids: readonly TorrentId[], options: { deleteFiles: boolean }): Promise<void>;
	/** Checks the files on disk against the Torrent's expected contents. */
	verify(ids: readonly TorrentId[]): Promise<void>;
	/** Asks the trackers for more peers now. */
	reannounce(ids: readonly TorrentId[]): Promise<void>;
	/** Torrents that are waiting start in this order. */
	moveInQueue(ids: readonly TorrentId[], to: QueueMove): Promise<void>;
	setLabels(ids: readonly TorrentId[], labels: readonly string[]): Promise<void>;
	/**
	 * Answers before anything has moved. A move that fails later shows up as the Torrent's error.
	 * Without `moveFiles`, the Daemon expects to find the files in the new folder already.
	 */
	move(ids: readonly TorrentId[], folder: string, options: { moveFiles: boolean }): Promise<void>;
	/** Renames one file or folder of a Torrent. Renaming the topmost one renames the Torrent. */
	rename(id: TorrentId, path: string, name: string): Promise<void>;

	getFacts(id: TorrentId): Promise<TorrentFacts>;
	getFiles(id: TorrentId): Promise<readonly TorrentFile[]>;
	changeFiles(id: TorrentId, indexes: readonly number[], change: FileChange): Promise<void>;
	getPeers(id: TorrentId): Promise<readonly Peer[]>;
	getTrackers(id: TorrentId): Promise<readonly Tracker[]>;
	/** One address per line, with a blank line between tiers. */
	getTrackerList(id: TorrentId): Promise<string>;
	setTrackerList(id: TorrentId, list: string): Promise<void>;
	getOptions(ids: readonly TorrentId[]): Promise<readonly TorrentOptions[]>;
	setOptions(ids: readonly TorrentId[], change: Partial<TorrentOptions>): Promise<void>;
	getMagnetLinks(ids: readonly TorrentId[]): Promise<readonly string[]>;

	getSettings(): Promise<DaemonSettings>;
	changeSettings(change: Partial<DaemonSettings>): Promise<void>;
	getStatistics(): Promise<Statistics>;
	getGroups(): Promise<readonly BandwidthGroup[]>;
	/** Adds a group, or changes the one with the same name. Groups cannot be removed. */
	setGroup(group: BandwidthGroup): Promise<void>;
	/** Whether peers can reach the Daemon. Asks a service of the Transmission project. */
	isPortOpen(): Promise<boolean>;
	/** Downloads the blocklist again. Returns the number of rules. */
	updateBlocklist(): Promise<number>;
}
