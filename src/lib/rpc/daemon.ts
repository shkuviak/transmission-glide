import type { Torrent, TorrentId } from '../domain/torrent';
import type { AddOptions, TorrentSource } from '../domain/torrent-source';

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

export interface DaemonInfo {
	readonly version: string;
	readonly downloadFolder: string;
}

/** Everything the app can ask of a Daemon, in our own terms. One implementation per protocol. */
export interface Daemon {
	/** Decides by itself whether a delta is safe; pass `full` to insist on the whole list. */
	syncTorrents(options?: { full?: boolean }): Promise<TorrentSync>;
	getTorrents(ids: readonly TorrentId[]): Promise<readonly Torrent[]>;
	getInfo(): Promise<DaemonInfo>;
	/** Bytes available in a folder on the Daemon's machine. */
	getFreeSpace(folder: string): Promise<number>;
	start(ids: readonly TorrentId[]): Promise<void>;
	stop(ids: readonly TorrentId[]): Promise<void>;
	add(source: TorrentSource, options: AddOptions): Promise<AddResult>;
	remove(ids: readonly TorrentId[], options: { deleteFiles: boolean }): Promise<void>;
}
