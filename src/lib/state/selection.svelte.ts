import type { Torrent, TorrentId } from '../domain/torrent';
import type { TorrentStore } from './torrent-store.svelte';

/** Which Torrent the user is on. Commands act on `targets`. */
export class Selection {
	current = $state<TorrentId | null>(null);
	readonly #torrents: Pick<TorrentStore, 'get'>;

	constructor(torrents: Pick<TorrentStore, 'get'>) {
		this.#torrents = torrents;
	}

	/** Leaves out anything the Daemon no longer has. */
	get targets(): readonly Torrent[] {
		const torrent = this.current === null ? undefined : this.#torrents.get(this.current);
		return torrent ? [torrent] : [];
	}
}
