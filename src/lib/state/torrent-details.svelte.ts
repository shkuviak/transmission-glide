import type { TorrentFacts } from '../domain/facts';
import type { Peer } from '../domain/peer';
import type { Tracker } from '../domain/tracker';
import type { Daemon } from '../rpc/daemon';
import { LiveDetail } from './live-detail.svelte';
import { TorrentFiles } from './torrent-files.svelte';

export const DETAIL_TABS = ['overview', 'files', 'peers', 'trackers'] as const;
export type DetailTab = (typeof DETAIL_TABS)[number];

type DetailsDaemon = Pick<
	Daemon,
	'getFacts' | 'getFiles' | 'changeFiles' | 'getPeers' | 'getTrackers'
>;

/** The detail pane, and the data behind each of its tabs. Only what is watched gets fetched. */
export class TorrentDetails {
	isOpen = $state(false);
	tab = $state<DetailTab>('overview');

	readonly facts: LiveDetail<TorrentFacts>;
	readonly files: TorrentFiles;
	readonly peers: LiveDetail<readonly Peer[]>;
	readonly trackers: LiveDetail<readonly Tracker[]>;

	constructor(daemon: DetailsDaemon) {
		this.facts = new LiveDetail((id) => daemon.getFacts(id));
		this.files = new TorrentFiles(daemon);
		this.peers = new LiveDetail((id) => daemon.getPeers(id));
		this.trackers = new LiveDetail((id) => daemon.getTrackers(id));
	}

	async refresh(): Promise<void> {
		await Promise.all(
			[this.facts, this.files, this.peers, this.trackers].map((part) => part.refresh())
		);
	}
}
