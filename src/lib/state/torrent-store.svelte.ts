import { SvelteMap } from 'svelte/reactivity';
import { rootPathOf } from '../domain/files';
import { applyLabelEdit, type LabelEdit } from '../domain/labels';
import type { QueueMove } from '../domain/settings';
import { stateAfterStart, type Torrent, type TorrentId } from '../domain/torrent';
import type { AddOptions, TorrentSource } from '../domain/torrent-source';
import type { AddResult, Daemon, TorrentSync } from '../rpc/daemon';

type TorrentDaemon = Pick<
	Daemon,
	| 'syncTorrents'
	| 'getTorrents'
	| 'getFiles'
	| 'start'
	| 'stop'
	| 'verify'
	| 'reannounce'
	| 'setLabels'
	| 'moveInQueue'
	| 'add'
	| 'remove'
	| 'move'
	| 'rename'
>;

type Change = Partial<Torrent>;

/**
 * The Torrents as we currently believe them to be: what the Daemon last reported, overlaid with
 * changes we have asked for but not seen confirmed.
 */
export class TorrentStore {
	readonly #daemon: TorrentDaemon;
	/** Keyed so that a changed Torrent only touches what displays that Torrent. */
	readonly #reported = new SvelteMap<TorrentId, Torrent>();
	/** Oldest first. Later changes win over earlier ones. */
	readonly #expected = new SvelteMap<TorrentId, readonly Change[]>();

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

	/** The labels of each Torrent change on their own: they need not have been the same before. */
	editLabels(ids: readonly TorrentId[], edit: LabelEdit): Promise<void> {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- local, never observed
		const groups = new Map<string, { ids: TorrentId[]; labels: string[] }>();
		for (const id of ids) {
			const torrent = this.get(id);
			if (!torrent) continue;
			const labels = applyLabelEdit(torrent.labels, edit);
			const key = JSON.stringify(labels);
			const group = groups.get(key);
			if (group) group.ids.push(id);
			else groups.set(key, { ids: [id], labels });
		}
		return this.#optimistically(
			ids,
			(torrent) => ({ labels: applyLabelEdit(torrent.labels, edit) }),
			async () => {
				for (const group of groups.values()) await this.#daemon.setLabels(group.ids, group.labels);
			}
		);
	}

	async verify(ids: readonly TorrentId[]): Promise<void> {
		await this.#daemon.verify(ids);
		this.#report(await this.#daemon.getTorrents(ids));
	}

	reannounce(ids: readonly TorrentId[]): Promise<void> {
		return this.#daemon.reannounce(ids);
	}

	/** Changes the position of other Torrents too, so everything is asked for again. */
	async moveInQueue(ids: readonly TorrentId[], to: QueueMove): Promise<void> {
		await this.#daemon.moveInQueue(ids, to);
		this.apply(await this.#daemon.syncTorrents({ full: true }));
	}

	/** Not optimistic: a move can take long, and can fail. */
	async move(
		ids: readonly TorrentId[],
		folder: string,
		options: { moveFiles: boolean }
	): Promise<void> {
		await this.#daemon.move(ids, folder, options);
		this.#report(await this.#daemon.getTorrents(ids));
	}

	/** Renames a file or folder of the Torrent, or without a path the Torrent as a whole. */
	async rename(id: TorrentId, name: string, path?: string): Promise<void> {
		const target = path ?? rootPathOf(await this.#daemon.getFiles(id));
		if (target === null) throw new Error('Its file list has not arrived yet.');
		await this.#daemon.rename(id, target, name);
		this.#report(await this.#daemon.getTorrents([id]));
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
		for (const [id, expected] of changes) {
			this.#expected.set(id, [...(this.#expected.get(id) ?? []), expected]);
		}
		try {
			await request();
			this.#report(await this.#daemon.getTorrents(ids));
		} finally {
			for (const [id, expected] of changes) {
				const others = this.#expected.get(id)?.filter((other) => other !== expected) ?? [];
				if (others.length > 0) this.#expected.set(id, others);
				else this.#expected.delete(id);
			}
		}
	}

	#report(torrents: readonly Torrent[]): void {
		for (const torrent of torrents) this.#reported.set(torrent.id, torrent);
	}

	#withExpected(torrent: Torrent): Torrent {
		const expected = this.#expected.get(torrent.id);
		return expected ? Object.assign({}, torrent, ...expected) : torrent;
	}
}
