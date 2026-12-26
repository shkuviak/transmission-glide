import type { SortKey } from '../domain/arrange';
import type { StateFilter } from '../domain/filter';
import type { Priority } from '../domain/priority';
import type { Torrent, TorrentState } from '../domain/torrent';
import type { DetailTab } from '../state/torrent-details.svelte';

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

export const PRIORITY_NAMES: Record<Priority, string> = {
	high: 'High',
	normal: 'Normal',
	low: 'Low'
};

export const TAB_NAMES: Record<DetailTab, string> = {
	overview: 'Overview',
	files: 'Files',
	peers: 'Peers',
	trackers: 'Trackers'
};

export const plural = (count: number, noun = 'torrent') =>
	`${count} ${noun}${count === 1 ? '' : 's'}`;

/** What a dialog is about: the Torrent's name, or how many there are. */
export const subjectOf = (torrents: readonly Torrent[]) =>
	torrents.length === 1 && torrents[0] ? torrents[0].name : plural(torrents.length);
