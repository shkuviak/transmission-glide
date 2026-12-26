import { arrange, type Arrangement } from '../domain/arrange';
import {
	createMatcher,
	filterChoices,
	NO_FILTER,
	type FilterChoices,
	type TorrentFilter
} from '../domain/filter';
import type { Torrent } from '../domain/torrent';
import type { Preferences } from './preferences.svelte';
import type { TorrentStore } from './torrent-store.svelte';

/** The Torrents as the list shows them: filtered and in order. */
export class TorrentView {
	#filter = $state.raw<TorrentFilter>(NO_FILTER);
	/** Set when the search field should take the focus, which it does as soon as it is there. */
	wantsSearch = $state(false);

	readonly #torrents: Pick<TorrentStore, 'all'>;
	readonly #preferences: Pick<Preferences, 'sort'>;

	readonly arrangement: Arrangement = $derived.by(() =>
		arrange(this.#torrents.all.filter(createMatcher(this.#filter)), this.#preferences.sort)
	);
	/** Top to bottom, as on screen. */
	readonly visible: readonly Torrent[] = $derived([
		...this.arrangement.needsAttention,
		...this.arrangement.others
	]);
	readonly choices: FilterChoices = $derived.by(() => filterChoices(this.#torrents.all));

	constructor(torrents: Pick<TorrentStore, 'all'>, preferences: Pick<Preferences, 'sort'>) {
		this.#torrents = torrents;
		this.#preferences = preferences;
	}

	get filter(): TorrentFilter {
		return this.#filter;
	}

	get isFiltered(): boolean {
		return Object.keys(NO_FILTER).some(
			(key) => this.#filter[key as keyof TorrentFilter] !== NO_FILTER[key as keyof TorrentFilter]
		);
	}

	/** Changes some groups and leaves the others as they are. */
	narrow(change: Partial<TorrentFilter>): void {
		this.#filter = { ...this.#filter, ...change };
	}

	showAll(): void {
		this.#filter = NO_FILTER;
	}
}
