export type Encryption = 'required' | 'preferred' | 'tolerated';

/** 0 is Sunday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * The Daemon's own settings. A limit keeps its value while it is off, so the switch and the value
 * are separate. Speeds are in kilobytes per second, times of day in minutes after midnight.
 */
export interface DaemonSettings {
	readonly downloadFolder: string;
	readonly startsAddedTorrents: boolean;
	readonly usesIncompleteFolder: boolean;
	readonly incompleteFolder: string;
	/** Adds `.part` to the names of files that are not complete. */
	readonly marksPartialFiles: boolean;
	/** Deletes `.torrent` files on the Daemon's machine once they are added. */
	readonly deletesTorrentFiles: boolean;
	/** Used for every public Torrent. One address per line, with a blank line between tiers. */
	readonly defaultTrackers: string;

	readonly limitsDownload: boolean;
	readonly downloadLimit: number;
	readonly limitsUpload: boolean;
	readonly uploadLimit: number;
	readonly isSlow: boolean;
	readonly slowDownloadLimit: number;
	readonly slowUploadLimit: number;
	readonly schedulesSlowMode: boolean;
	readonly slowModeStart: number;
	readonly slowModeEnd: number;
	readonly slowModeDays: readonly Weekday[];

	readonly limitsRatio: boolean;
	readonly ratioLimit: number;
	readonly limitsIdle: boolean;
	/** Minutes without traffic. */
	readonly idleLimit: number;

	readonly limitsDownloads: boolean;
	readonly maxDownloads: number;
	readonly limitsSeeds: boolean;
	readonly maxSeeds: number;
	/** Lets the next Torrent start when one has had no traffic for a while. */
	readonly skipsStalled: boolean;
	readonly stalledMinutes: number;

	readonly port: number;
	readonly usesRandomPort: boolean;
	readonly forwardsPort: boolean;
	readonly maxPeers: number;
	readonly maxPeersPerTorrent: number;
	readonly encryption: Encryption;
	readonly usesDht: boolean;
	readonly usesPex: boolean;
	readonly usesLpd: boolean;
	readonly usesUtp: boolean;
	readonly usesBlocklist: boolean;
	readonly blocklistUrl: string;

	/** Megabytes. */
	readonly cacheSize: number;
	readonly runsScriptWhenAdded: boolean;
	readonly scriptWhenAdded: string;
	readonly runsScriptWhenDownloaded: boolean;
	readonly scriptWhenDownloaded: string;
	readonly runsScriptWhenSeeded: boolean;
	readonly scriptWhenSeeded: string;
}

/** A limit that several Torrents share. */
export interface BandwidthGroup {
	readonly name: string;
	/** Kilobytes per second, or null for no limit. */
	readonly downloadLimit: number | null;
	readonly uploadLimit: number | null;
	/** Whether the Daemon's speed limits apply as well. */
	readonly obeysGlobalLimits: boolean;
}

export interface Usage {
	readonly downloaded: number;
	readonly uploaded: number;
	readonly addedFiles: number;
	readonly runningSeconds: number;
}

export interface Statistics {
	/** Since the Daemon started. */
	readonly current: Usage;
	readonly total: Usage;
	/** How often the Daemon has been started. */
	readonly starts: number;
}

export type QueueMove = 'top' | 'up' | 'down' | 'bottom';

/** "07:30" for 450. */
export function toClockTime(minutes: number): string {
	const pad = (value: number) => String(value).padStart(2, '0');
	return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** Null when the text is not a time. */
export function fromClockTime(text: string): number | null {
	const match = /^([01]\d|2[0-3]):([0-5]\d)/.exec(text);
	return match && Number(match[1]) * 60 + Number(match[2]);
}
