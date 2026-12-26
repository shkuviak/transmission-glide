import type { Torrent, TorrentId } from '../domain/torrent';

/** Either the whole list, or what changed since the previous call. */
export type TorrentSync =
	| { readonly kind: 'full'; readonly torrents: readonly Torrent[] }
	| {
			readonly kind: 'delta';
			readonly updated: readonly Torrent[];
			readonly removed: readonly TorrentId[];
	  };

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
}
