import { isActive, isStalled, type Torrent, type TorrentState } from './torrent';

export type StateFilter = 'all' | 'active' | TorrentState | 'stalled' | 'error';

/** One choice per group; null means any. All groups must match. */
export interface TorrentFilter {
	readonly state: StateFilter;
	readonly label: string | null;
	readonly tracker: string | null;
	readonly folder: string | null;
	readonly search: string;
}

export const NO_FILTER: TorrentFilter = {
	state: 'all',
	label: null,
	tracker: null,
	folder: null,
	search: ''
};

export const STATE_FILTERS: readonly StateFilter[] = [
	'all',
	'active',
	'downloading',
	'seeding',
	'stopped',
	'queued',
	'verifying',
	'stalled',
	'error'
];

export function matchesState(torrent: Torrent, state: StateFilter): boolean {
	switch (state) {
		case 'all':
			return true;
		case 'active':
			return isActive(torrent);
		case 'stalled':
			return isStalled(torrent);
		case 'error':
			return torrent.error !== null;
		default:
			return torrent.state === state;
	}
}

/** Every word of the search must appear in the name, in any order. */
export function createMatcher(filter: TorrentFilter): (torrent: Torrent) => boolean {
	const words = filter.search.toLowerCase().split(/\s+/).filter(Boolean);
	return (torrent) => {
		if (!matchesState(torrent, filter.state)) return false;
		if (filter.label !== null && !torrent.labels.includes(filter.label)) return false;
		if (filter.tracker !== null && !torrent.trackers.includes(filter.tracker)) return false;
		if (filter.folder !== null && torrent.folder !== filter.folder) return false;
		if (words.length === 0) return true;
		const name = torrent.name.toLowerCase();
		return words.every((word) => name.includes(word));
	};
}

export interface Choice<Value = string> {
	readonly value: Value;
	readonly count: number;
}

/** What each filter group offers, with the number of Torrents behind each choice. */
export interface FilterChoices {
	readonly states: readonly Choice<StateFilter>[];
	readonly labels: readonly Choice[];
	readonly trackers: readonly Choice[];
	readonly folders: readonly Choice[];
}

export function filterChoices(torrents: readonly Torrent[]): FilterChoices {
	return {
		states: STATE_FILTERS.map((state) => ({
			value: state,
			count: torrents.filter((torrent) => matchesState(torrent, state)).length
		})),
		labels: tally(torrents.flatMap((torrent) => torrent.labels)),
		trackers: tally(torrents.flatMap((torrent) => torrent.trackers)),
		folders: tally(torrents.map((torrent) => torrent.folder))
	};
}

function tally(values: readonly string[]): Choice[] {
	const counts = new Map<string, number>();
	for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
	return [...counts]
		.map(([value, count]) => ({ value, count }))
		.sort((a, b) => a.value.localeCompare(b.value));
}
