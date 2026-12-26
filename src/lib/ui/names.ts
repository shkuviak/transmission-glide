import type { SortKey } from '../domain/arrange';
import type { StateFilter } from '../domain/filter';
import type { TorrentState } from '../domain/torrent';

export const STATE_NAMES: Record<TorrentState, string> = {
	stopped: 'Stopped',
	queued: 'Queued',
	verifying: 'Verifying',
	downloading: 'Downloading',
	seeding: 'Seeding'
};

export const STATE_FILTER_NAMES: Record<StateFilter, string> = {
	...STATE_NAMES,
	all: 'All torrents',
	active: 'Active',
	stalled: 'Stalled',
	error: 'Error'
};

export const SORT_NAMES: Record<SortKey, string> = {
	state: 'State',
	name: 'Name',
	added: 'Date added',
	progress: 'Progress',
	size: 'Size',
	ratio: 'Ratio',
	queue: 'Queue position'
};

export const plural = (count: number, noun = 'torrent') =>
	`${count} ${noun}${count === 1 ? '' : 's'}`;
