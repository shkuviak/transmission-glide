import { SvelteMap } from 'svelte/reactivity';
import { stateAfterStart, type Torrent, type TorrentId } from '../domain/torrent';
import type { AddOptions, TorrentSource } from '../domain/torrent-source';
import type { AddResult, Daemon, TorrentSync } from '../rpc/daemon';

type TorrentDaemon = Pick<Daemon, 'getTorrents' | 'start' | 'stop' | 'add' | 'remove'>;

type Change = Partial<Torrent>;

/**
 * The Torrents as we currently believe them to be: what the Daemon last reported, overlaid with
 * changes we have asked for but not seen confirmed.
 */
export class TorrentStore {
	readonly #daemon: TorrentDaemon;
	/** Keyed so that a changed Torrent only touches what displays that Torrent. */
	readonly #reported = new SvelteMap<TorrentId, Torrent>();
	readonly #expected = new SvelteMap<TorrentId, Change>();

	readonly all: readonly Torrent[] = $derived(
		[...this.#reported.values()].map((torrent) => this.#withExpected(torrent))
	);

	constructor(daemon: TorrentDaemon) {
		this.#daemon = daemon;
	}

	get(id: TorrentId): Torrent | undefined {
		const torrent = this.#reported.get(id);
		return torrent && this.#withExpected(torrent);
	}

	apply(sync: TorrentSync): void {
		if (sync.kind === 'delta') {
			this.#report(sync.updated);
			for (const id of sync.removed) this.#reported.delete(id);
			return;
		}
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- local, never observed
		const present = new Set(sync.torrents.map((torrent) => torrent.id));
		for (const id of [...this.#reported.keys()]) {
			if (!present.has(id)) this.#reported.delete(id);
		}
		this.#report(sync.torrents);
	}

	start(ids: readonly TorrentId[]): Promise<void> {
		return this.#optimistically(
			ids,
			(torrent) => ({ state: stateAfterStart(torrent) }),
			() => this.#daemon.start(ids)
		);
	}

	stop(ids: readonly TorrentId[]): Promise<void> {
		return this.#optimistically(
			ids,
			() => ({ state: 'stopped', downloadSpeed: 0, uploadSpeed: 0, secondsLeft: null }),
			() => this.#daemon.stop(ids)
		);
	}

	async add(source: TorrentSource, options: AddOptions): Promise<AddResult> {
		const result = await this.#daemon.add(source, options);
		this.#report(await this.#daemon.getTorrents([result.id]));
		return result;
	}

	/** Not optimistic: nothing disappears before the Daemon has confirmed. */
	async remove(ids: readonly TorrentId[], options: { deleteFiles: boolean }): Promise<void> {
		await this.#daemon.remove(ids, options);
		for (const id of ids) this.#reported.delete(id);
	}

	/** Shows a change at once, and drops it when the Daemon confirms or refuses. */
	async #optimistically(
		ids: readonly TorrentId[],
		change: (torrent: Torrent) => Change,
		request: () => Promise<void>
	): Promise<void> {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- local, never observed
		const changes = new Map<TorrentId, Change>();
		for (const id of ids) {
			const torrent = this.get(id);
			if (torrent) changes.set(id, change(torrent));
		}
		for (const [id, expected] of changes) this.#expected.set(id, expected);
		try {
			await request();
			this.#report(await this.#daemon.getTorrents(ids));
		} finally {
			for (const [id, expected] of changes) {
				// A newer request for the same Torrent may have replaced ours.
				if (this.#expected.get(id) === expected) this.#expected.delete(id);
			}
		}
	}

	#report(torrents: readonly Torrent[]): void {
		for (const torrent of torrents) this.#reported.set(torrent.id, torrent);
	}

	#withExpected(torrent: Torrent): Torrent {
		const expected = this.#expected.get(torrent.id);
		return expected ? { ...torrent, ...expected } : torrent;
	}
}
