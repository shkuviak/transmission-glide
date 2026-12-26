import type { Torrent, TorrentState } from './torrent';

type Compare = (a: Torrent, b: Torrent) => number;

const STATE_ORDER: Record<TorrentState, number> = {
	downloading: 0,
	verifying: 1,
	queued: 2,
	seeding: 3,
	stopped: 4
};

const byName: Compare = (a, b) => a.name.localeCompare(b.name);

/** None of these use speeds: rows must not jump around on every update. */
const COMPARATORS = {
	state: (a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state],
	name: byName,
	added: (a, b) => b.addedAt.getTime() - a.addedAt.getTime(),
	progress: (a, b) => a.progress - b.progress,
	size: (a, b) => b.wantedSize - a.wantedSize,
	ratio: (a, b) => (b.ratio ?? -1) - (a.ratio ?? -1),
	queue: (a, b) => a.queuePosition - b.queuePosition
} as const satisfies Record<string, Compare>;

export type SortKey = keyof typeof COMPARATORS;
export const SORT_KEYS = Object.keys(COMPARATORS) as SortKey[];

export interface Arrangement {
	/** Torrents with an Error, always listed first. */
	readonly needsAttention: readonly Torrent[];
	readonly others: readonly Torrent[];
}

export function arrange(torrents: readonly Torrent[], sort: SortKey): Arrangement {
	const compare: Compare = COMPARATORS[sort];
	const sorted = torrents.toSorted((a, b) => compare(a, b) || byName(a, b));
	return {
		needsAttention: sorted.filter((torrent) => torrent.error !== null),
		others: sorted.filter((torrent) => torrent.error === null)
	};
}
