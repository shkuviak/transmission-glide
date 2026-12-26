import type {
	BandwidthGroup,
	DaemonSettings,
	Statistics,
	Usage,
	Weekday
} from '../domain/settings';

// How Transmission 4.0.x names its settings (docs/rpc-spec.md §4 in its repository).

/** Typed as a record so that a setting missing here is a compile error. */
const WIRE_NAMES: Record<keyof DaemonSettings, string> = {
	downloadFolder: 'download-dir',
	startsAddedTorrents: 'start-added-torrents',
	usesIncompleteFolder: 'incomplete-dir-enabled',
	incompleteFolder: 'incomplete-dir',
	marksPartialFiles: 'rename-partial-files',
	deletesTorrentFiles: 'trash-original-torrent-files',
	defaultTrackers: 'default-trackers',
	limitsDownload: 'speed-limit-down-enabled',
	downloadLimit: 'speed-limit-down',
	limitsUpload: 'speed-limit-up-enabled',
	uploadLimit: 'speed-limit-up',
	isSlow: 'alt-speed-enabled',
	slowDownloadLimit: 'alt-speed-down',
	slowUploadLimit: 'alt-speed-up',
	schedulesSlowMode: 'alt-speed-time-enabled',
	slowModeStart: 'alt-speed-time-begin',
	slowModeEnd: 'alt-speed-time-end',
	slowModeDays: 'alt-speed-time-day',
	limitsRatio: 'seedRatioLimited',
	ratioLimit: 'seedRatioLimit',
	limitsIdle: 'idle-seeding-limit-enabled',
	idleLimit: 'idle-seeding-limit',
	limitsDownloads: 'download-queue-enabled',
	maxDownloads: 'download-queue-size',
	limitsSeeds: 'seed-queue-enabled',
	maxSeeds: 'seed-queue-size',
	skipsStalled: 'queue-stalled-enabled',
	stalledMinutes: 'queue-stalled-minutes',
	port: 'peer-port',
	usesRandomPort: 'peer-port-random-on-start',
	forwardsPort: 'port-forwarding-enabled',
	maxPeers: 'peer-limit-global',
	maxPeersPerTorrent: 'peer-limit-per-torrent',
	encryption: 'encryption',
	usesDht: 'dht-enabled',
	usesPex: 'pex-enabled',
	usesLpd: 'lpd-enabled',
	usesUtp: 'utp-enabled',
	usesBlocklist: 'blocklist-enabled',
	blocklistUrl: 'blocklist-url',
	cacheSize: 'cache-size-mb',
	runsScriptWhenAdded: 'script-torrent-added-enabled',
	scriptWhenAdded: 'script-torrent-added-filename',
	runsScriptWhenDownloaded: 'script-torrent-done-enabled',
	scriptWhenDownloaded: 'script-torrent-done-filename',
	runsScriptWhenSeeded: 'script-torrent-done-seeding-enabled',
	scriptWhenSeeded: 'script-torrent-done-seeding-filename'
};
const NAMES = Object.entries(WIRE_NAMES) as [keyof DaemonSettings, string][];
export const SETTINGS_FIELDS = Object.values(WIRE_NAMES);

const WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/** Everything has the same meaning on both sides, except that the wire packs days into bits. */
export function toSettings(wire: Record<string, unknown>): DaemonSettings {
	const settings = Object.fromEntries(NAMES.map(([name, wireName]) => [name, wire[wireName]]));
	const days = Number(settings.slowModeDays);
	settings.slowModeDays = WEEKDAYS.filter((day) => days & (1 << day));
	return settings as unknown as DaemonSettings;
}

export function toWireSettings(change: Partial<DaemonSettings>): Record<string, unknown> {
	return Object.fromEntries(
		NAMES.filter(([name]) => change[name] !== undefined).map(([name, wireName]) => [
			wireName,
			name === 'slowModeDays'
				? change.slowModeDays?.reduce<number>((bits, day) => bits | (1 << day), 0)
				: change[name]
		])
	);
}

export interface WireGroup {
	name: string;
	'speed-limit-down-enabled': boolean;
	'speed-limit-down': number;
	'speed-limit-up-enabled': boolean;
	'speed-limit-up': number;
	honorsSessionLimits: boolean;
}

export function toGroup(wire: WireGroup): BandwidthGroup {
	return {
		name: wire.name,
		downloadLimit: wire['speed-limit-down-enabled'] ? wire['speed-limit-down'] : null,
		uploadLimit: wire['speed-limit-up-enabled'] ? wire['speed-limit-up'] : null,
		obeysGlobalLimits: wire.honorsSessionLimits
	};
}

export function toWireGroup(group: BandwidthGroup): Partial<WireGroup> {
	return {
		name: group.name,
		'speed-limit-down-enabled': group.downloadLimit !== null,
		...(group.downloadLimit !== null && { 'speed-limit-down': group.downloadLimit }),
		'speed-limit-up-enabled': group.uploadLimit !== null,
		...(group.uploadLimit !== null && { 'speed-limit-up': group.uploadLimit }),
		honorsSessionLimits: group.obeysGlobalLimits
	};
}

interface WireUsage {
	uploadedBytes: number;
	downloadedBytes: number;
	filesAdded: number;
	sessionCount: number;
	secondsActive: number;
}
export interface WireStatistics {
	'current-stats': WireUsage;
	'cumulative-stats': WireUsage;
}

export function toStatistics(wire: WireStatistics): Statistics {
	return {
		current: toUsage(wire['current-stats']),
		total: toUsage(wire['cumulative-stats']),
		starts: wire['cumulative-stats'].sessionCount
	};
}

function toUsage(wire: WireUsage): Usage {
	return {
		downloaded: wire.downloadedBytes,
		uploaded: wire.uploadedBytes,
		addedFiles: wire.filesAdded,
		runningSeconds: wire.secondsActive
	};
}
