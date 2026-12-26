import type { TorrentFacts } from '../domain/facts';
import type { TorrentFile } from '../domain/files';
import type { SeedLimit, TorrentOptions } from '../domain/options';
import type { Peer } from '../domain/peer';
import type { Priority } from '../domain/priority';
import type { Tracker } from '../domain/tracker';

// What Transmission 4.0.x reports about one torrent (docs/rpc-spec.md §3.3 in its repository).
// The field lists are typed as records so that a missing one is a compile error.

type Fields<Wire> = Record<keyof Wire, true>;
const namesOf = <Wire>(fields: Fields<Wire>) => Object.keys(fields) as (keyof Wire)[];

const PRIORITY_NUMBERS: Record<Priority, number> = { low: -1, normal: 0, high: 1 };

export const toWirePriority = (priority: Priority): number => PRIORITY_NUMBERS[priority];

function toPriority(number: number): Priority {
	if (number < 0) return 'low';
	return number > 0 ? 'high' : 'normal';
}

/** The wire has no way to say "never" other than zero. */
const toDate = (seconds: number) => (seconds > 0 ? new Date(seconds * 1000) : null);

export interface WireFacts {
	totalSize: number;
	sizeWhenDone: number;
	leftUntilDone: number;
	desiredAvailable: number;
	downloadedEver: number;
	uploadedEver: number;
	corruptEver: number;
	peersConnected: number;
	pieceCount: number;
	pieceSize: number;
	isPrivate: boolean;
	comment: string;
	creator: string;
	dateCreated: number;
	doneDate: number;
	activityDate: number;
}
export const FACTS_FIELDS = namesOf<WireFacts>({
	totalSize: true,
	sizeWhenDone: true,
	leftUntilDone: true,
	desiredAvailable: true,
	downloadedEver: true,
	uploadedEver: true,
	corruptEver: true,
	peersConnected: true,
	pieceCount: true,
	pieceSize: true,
	isPrivate: true,
	comment: true,
	creator: true,
	dateCreated: true,
	doneDate: true,
	activityDate: true
});

export function toFacts(wire: WireFacts): TorrentFacts {
	const reachable = wire.sizeWhenDone - wire.leftUntilDone + wire.desiredAvailable;
	return {
		totalSize: wire.totalSize,
		downloadedEver: wire.downloadedEver,
		uploadedEver: wire.uploadedEver,
		corruptEver: wire.corruptEver,
		availability: wire.sizeWhenDone > 0 ? Math.min(1, reachable / wire.sizeWhenDone) : 0,
		connectedPeers: wire.peersConnected,
		pieceCount: wire.pieceCount,
		pieceSize: wire.pieceSize,
		isPrivate: wire.isPrivate,
		comment: wire.comment,
		creator: wire.creator,
		createdAt: toDate(wire.dateCreated),
		completedAt: toDate(wire.doneDate),
		lastActiveAt: toDate(wire.activityDate)
	};
}

export interface WireFiles {
	files: { name: string; length: number; bytesCompleted: number }[];
	/** Same order as `files`. `wanted` is a boolean or 0 and 1, depending on the version. */
	fileStats: { wanted: boolean | number; priority: number }[];
}
export const FILES_FIELDS = namesOf<WireFiles>({ files: true, fileStats: true });

export function toFiles({ files, fileStats }: WireFiles): TorrentFile[] {
	return files.map((file, index) => ({
		index,
		path: file.name,
		size: file.length,
		downloadedSize: file.bytesCompleted,
		wanted: Boolean(fileStats[index]?.wanted),
		priority: toPriority(fileStats[index]?.priority ?? 0)
	}));
}

export interface WirePeers {
	peers: {
		address: string;
		port: number;
		clientName: string;
		progress: number;
		rateToClient: number;
		rateToPeer: number;
		isEncrypted: boolean;
	}[];
}
export const PEERS_FIELDS = namesOf<WirePeers>({ peers: true });

export function toPeers({ peers }: WirePeers): Peer[] {
	return peers.map((peer) => ({
		address: peer.address,
		port: peer.port,
		client: peer.clientName,
		progress: peer.progress,
		downloadSpeed: peer.rateToClient,
		uploadSpeed: peer.rateToPeer,
		isEncrypted: peer.isEncrypted
	}));
}

export interface WireTrackers {
	trackerStats: {
		id: number;
		tier: number;
		announce: string;
		isBackup: boolean;
		announceState: number;
		hasAnnounced: boolean;
		lastAnnounceSucceeded: boolean;
		lastAnnounceTimedOut: boolean;
		lastAnnounceResult: string;
		lastAnnounceTime: number;
		nextAnnounceTime: number;
		seederCount: number;
		leecherCount: number;
	}[];
}
export const TRACKERS_FIELDS = namesOf<WireTrackers>({ trackerStats: true });

const ANNOUNCE_WAITING = 1;
const ANNOUNCE_ACTIVE = 3;

export function toTrackers({ trackerStats }: WireTrackers): Tracker[] {
	return trackerStats.map((tracker) => ({
		id: tracker.id,
		tier: tracker.tier,
		url: tracker.announce,
		isBackup: tracker.isBackup,
		isAnnouncing: tracker.announceState === ANNOUNCE_ACTIVE,
		lastAnnounce: toLastAnnounce(tracker),
		nextAnnounceAt:
			tracker.announceState === ANNOUNCE_WAITING ? toDate(tracker.nextAnnounceTime) : null,
		seeders: tracker.seederCount < 0 ? null : tracker.seederCount,
		downloaders: tracker.leecherCount < 0 ? null : tracker.leecherCount
	}));
}

function toLastAnnounce(tracker: WireTrackers['trackerStats'][number]): Tracker['lastAnnounce'] {
	const at = toDate(tracker.lastAnnounceTime);
	if (!tracker.hasAnnounced || at === null) return null;
	if (tracker.lastAnnounceSucceeded) return { at, problem: null };
	const reason = tracker.lastAnnounceTimedOut ? 'No answer' : tracker.lastAnnounceResult;
	return { at, problem: reason || 'Failed' };
}

export interface WireOptions {
	bandwidthPriority: number;
	downloadLimited: boolean;
	downloadLimit: number;
	uploadLimited: boolean;
	uploadLimit: number;
	honorsSessionLimits: boolean;
	'peer-limit': number;
	seedRatioMode: number;
	seedRatioLimit: number;
	seedIdleMode: number;
	seedIdleLimit: number;
	group: string;
}
export const OPTIONS_FIELDS = namesOf<WireOptions>({
	bandwidthPriority: true,
	downloadLimited: true,
	downloadLimit: true,
	uploadLimited: true,
	uploadLimit: true,
	honorsSessionLimits: true,
	'peer-limit': true,
	seedRatioMode: true,
	seedRatioLimit: true,
	seedIdleMode: true,
	seedIdleLimit: true,
	group: true
});

const LIMIT_GLOBAL = 0;
const LIMIT_OWN = 1;
const LIMIT_NEVER = 2;

export function toOptions(wire: WireOptions): TorrentOptions {
	return {
		priority: toPriority(wire.bandwidthPriority),
		downloadLimit: wire.downloadLimited ? wire.downloadLimit : null,
		uploadLimit: wire.uploadLimited ? wire.uploadLimit : null,
		obeysGlobalLimits: wire.honorsSessionLimits,
		maxPeers: wire['peer-limit'],
		ratioLimit: toSeedLimit(wire.seedRatioMode, wire.seedRatioLimit),
		idleLimit: toSeedLimit(wire.seedIdleMode, wire.seedIdleLimit),
		group: wire.group
	};
}

function toSeedLimit(mode: number, value: number): SeedLimit {
	if (mode === LIMIT_OWN) return value;
	return mode === LIMIT_NEVER ? 'never' : 'global';
}

/** Mentions only what changes, so everything else keeps its value on the Daemon. */
export function toWireOptions(change: Partial<TorrentOptions>): Partial<WireOptions> {
	const wire: Partial<WireOptions> = {};
	if (change.priority !== undefined) wire.bandwidthPriority = toWirePriority(change.priority);
	if (change.downloadLimit !== undefined) {
		wire.downloadLimited = change.downloadLimit !== null;
		if (change.downloadLimit !== null) wire.downloadLimit = change.downloadLimit;
	}
	if (change.uploadLimit !== undefined) {
		wire.uploadLimited = change.uploadLimit !== null;
		if (change.uploadLimit !== null) wire.uploadLimit = change.uploadLimit;
	}
	if (change.obeysGlobalLimits !== undefined) wire.honorsSessionLimits = change.obeysGlobalLimits;
	if (change.maxPeers !== undefined) wire['peer-limit'] = change.maxPeers;
	if (change.ratioLimit !== undefined) {
		wire.seedRatioMode = toWireMode(change.ratioLimit);
		if (typeof change.ratioLimit === 'number') wire.seedRatioLimit = change.ratioLimit;
	}
	if (change.idleLimit !== undefined) {
		wire.seedIdleMode = toWireMode(change.idleLimit);
		if (typeof change.idleLimit === 'number') wire.seedIdleLimit = change.idleLimit;
	}
	if (change.group !== undefined) wire.group = change.group;
	return wire;
}

function toWireMode(limit: SeedLimit): number {
	if (limit === 'global') return LIMIT_GLOBAL;
	return limit === 'never' ? LIMIT_NEVER : LIMIT_OWN;
}
