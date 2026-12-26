import type { Torrent } from './torrent';

/** Builds a Torrent for tests. */
export function aTorrent(overrides: Partial<Torrent> = {}): Torrent {
	return {
		id: 'hash-1',
		name: 'debian.iso',
		state: 'stopped',
		error: null,
		wantedSize: 1000,
		downloadedSize: 500,
		progress: 0.5,
		verifyProgress: 0,
		hasMetadata: true,
		downloadSpeed: 0,
		uploadSpeed: 0,
		ratio: 0,
		secondsLeft: null,
		labels: [],
		trackers: [],
		folder: '/downloads',
		addedAt: new Date(0),
		queuePosition: 0,
		...overrides
	};
}
