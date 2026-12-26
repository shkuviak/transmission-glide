/** A Torrent's info hash: stable across Daemon restarts, unlike the numeric ids on the wire. */
export type TorrentId = string;

export type TorrentState = 'stopped' | 'queued' | 'verifying' | 'downloading' | 'seeding';

export interface Torrent {
	readonly id: TorrentId;
	readonly name: string;
	readonly state: TorrentState;
	/** A problem reported alongside the state, or null. */
	readonly error: string | null;
	/** Bytes of the files chosen for download. */
	readonly wantedSize: number;
	readonly downloadedSize: number;
	/** Share of the wanted data that is present, 0 to 1. */
	readonly progress: number;
	/** Share of the files checked so far, 0 to 1. Meaningful only while verifying. */
	readonly verifyProgress: number;
	/** False for a magnet link whose file list has not arrived yet. */
	readonly hasMetadata: boolean;
	/** Bytes per second. */
	readonly downloadSpeed: number;
	/** Bytes per second. */
	readonly uploadSpeed: number;
	/** Uploaded over downloaded, or null when nothing has been downloaded. */
	readonly ratio: number | null;
	/** Seconds until complete, or null when unknown. */
	readonly secondsLeft: number | null;
	readonly labels: readonly string[];
	/** Short tracker names, without duplicates. */
	readonly trackers: readonly string[];
	readonly folder: string;
	readonly addedAt: Date;
	readonly queuePosition: number;
}

export function isActive(torrent: Torrent): boolean {
	return torrent.downloadSpeed > 0 || torrent.uploadSpeed > 0;
}

export function isStalled(torrent: Torrent): boolean {
	return (torrent.state === 'downloading' || torrent.state === 'seeding') && !isActive(torrent);
}

export function isComplete(torrent: Torrent): boolean {
	return torrent.hasMetadata && torrent.progress >= 1;
}

/** The state we expect right after starting a Torrent, until the Daemon reports the real one. */
export function stateAfterStart(torrent: Torrent): TorrentState {
	if (torrent.state !== 'stopped') return torrent.state;
	return isComplete(torrent) ? 'seeding' : 'downloading';
}
