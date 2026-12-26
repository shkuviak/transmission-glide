import { SvelteSet } from 'svelte/reactivity';
import type { Torrent, TorrentId } from '../domain/torrent';
import type { TorrentView } from './torrent-view.svelte';

/**
 * Which Torrents the user is working on: any number of selected ones, or else the current one.
 * Only visible Torrents count, so that a Command never touches something the user cannot see.
 */
export class Selection {
	/** Where the keyboard is. */
	current = $state<TorrentId | null>(null);
	/** Goes up each time the current Torrent should be brought into view. */
	revealRequests = $state(0);

	readonly #view: Pick<TorrentView, 'visible'>;
	readonly #selected = new SvelteSet<TorrentId>();
	/** The fixed end of a range. */
	#anchor: TorrentId | null = null;

	/** The explicitly selected Torrents. */
	readonly selected: readonly Torrent[] = $derived.by(() =>
		this.#selected.size === 0
			? []
			: this.#view.visible.filter((torrent) => this.#selected.has(torrent.id))
	);
	/** What Commands act on. */
	readonly targets: readonly Torrent[] = $derived.by(() =>
		this.#selected.size > 0
			? this.selected
			: this.#view.visible.filter((torrent) => torrent.id === this.current)
	);

	constructor(view: Pick<TorrentView, 'visible'>) {
		this.#view = view;
	}

	isSelected(id: TorrentId): boolean {
		return this.#selected.has(id);
	}

	/** Makes one Torrent current and drops the selection. */
	focus(id: TorrentId): void {
		this.#selected.clear();
		this.current = this.#anchor = id;
	}

	toggle(id: TorrentId): void {
		if (!this.#selected.delete(id)) this.#selected.add(id);
		this.current = this.#anchor = id;
	}

	/** Like `toggle`, but the current Torrent joins in: how Ctrl-click works in file managers. */
	toggleFromCurrent(id: TorrentId): void {
		if (this.#selected.size === 0 && this.current !== null && this.current !== id) {
			this.#selected.add(this.current);
		}
		this.toggle(id);
	}

	/** Selects everything between the anchor and this Torrent. */
	extendTo(id: TorrentId): void {
		const visible = this.#view.visible;
		const indexOf = (wanted: TorrentId | null) =>
			visible.findIndex((torrent) => torrent.id === wanted);
		const to = indexOf(id);
		if (to < 0) return;
		let from = indexOf(this.#anchor);
		if (from < 0) {
			from = to;
			this.#anchor = id;
		}
		this.#selected.clear();
		for (const torrent of visible.slice(Math.min(from, to), Math.max(from, to) + 1)) {
			this.#selected.add(torrent.id);
		}
		this.current = id;
	}

	/** Moves up or down the list, dragging the selection along when `extend` is set. */
	move(step: 1 | -1, { extend = false } = {}): void {
		const visible = this.#view.visible;
		const from = visible.findIndex((torrent) => torrent.id === this.current);
		const next = visible[from < 0 ? 0 : Math.min(visible.length - 1, Math.max(0, from + step))];
		if (!next) return;
		if (extend) this.extendTo(next.id);
		else this.focus(next.id);
		this.revealRequests++;
	}

	selectAll(): void {
		for (const torrent of this.#view.visible) this.#selected.add(torrent.id);
	}

	/** Steps back: first drops the selection, then the current Torrent. */
	clear(): void {
		if (this.#selected.size > 0) this.#selected.clear();
		else this.current = this.#anchor = null;
	}

	/** Forgets whatever is no longer visible, so that it does not come back selected. */
	prune(): void {
		if (this.#selected.size === 0 && this.current === null) return;
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- local, never observed
		const visible = new Set(this.#view.visible.map((torrent) => torrent.id));
		for (const id of [...this.#selected]) {
			if (!visible.has(id)) this.#selected.delete(id);
		}
		if (this.current !== null && !visible.has(this.current)) this.current = null;
	}
}
