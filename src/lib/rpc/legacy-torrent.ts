import type { Torrent, TorrentState } from '../domain/torrent';

/** A torrent as Transmission 4.0.x reports it (docs/rpc-spec.md §3.3 in its repository). */
export interface WireTorrent {
	id: number;
	hashString: string;
	name: string;
	status: number;
	error: number;
	errorString: string;
	sizeWhenDone: number;
	leftUntilDone: number;
	percentDone: number;
	recheckProgress: number;
	metadataPercentComplete: number;
	rateDownload: number;
	rateUpload: number;
	uploadRatio: number;
	eta: number;
	labels: string[];
	trackers: { sitename: string }[];
	downloadDir: string;
	addedDate: number;
	queuePosition: number;
}

/** Typed as a record so that a field missing here is a compile error. */
const FIELDS: Record<keyof WireTorrent, true> = {
	id: true,
	hashString: true,
	name: true,
	status: true,
	error: true,
	errorString: true,
	sizeWhenDone: true,
	leftUntilDone: true,
	percentDone: true,
	recheckProgress: true,
	metadataPercentComplete: true,
	rateDownload: true,
	rateUpload: true,
	uploadRatio: true,
	eta: true,
	labels: true,
	trackers: true,
	downloadDir: true,
	addedDate: true,
	queuePosition: true
};
export const WIRE_FIELDS = Object.keys(FIELDS) as (keyof WireTorrent)[];

/** Indexed by the wire's status number. */
const STATES: readonly TorrentState[] = [
	'stopped',
	'queued', // to verify
	'verifying',
	'queued', // to download
	'downloading',
	'queued', // to seed
	'seeding'
];

const RATIO_INFINITE = -2;

export function toTorrent(wire: WireTorrent): Torrent {
	return {
		id: wire.hashString,
		name: wire.name,
		state: STATES[wire.status] ?? 'stopped',
		error: wire.error === 0 ? null : wire.errorString || 'Unknown error',
		wantedSize: wire.sizeWhenDone,
		downloadedSize: wire.sizeWhenDone - wire.leftUntilDone,
		progress: wire.percentDone,
		verifyProgress: wire.recheckProgress,
		hasMetadata: wire.metadataPercentComplete >= 1,
		downloadSpeed: wire.rateDownload,
		uploadSpeed: wire.rateUpload,
		ratio: toRatio(wire.uploadRatio),
		secondsLeft: wire.eta < 0 ? null : wire.eta,
		labels: wire.labels,
		trackers: [...new Set(wire.trackers.map((tracker) => tracker.sitename))],
		folder: wire.downloadDir,
		addedAt: new Date(wire.addedDate * 1000),
		queuePosition: wire.queuePosition
	};
}

function toRatio(ratio: number): number | null {
	if (ratio === RATIO_INFINITE) return Infinity;
	return ratio < 0 ? null : ratio;
}
