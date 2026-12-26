import { SORT_KEYS, type SortKey } from '../domain/arrange';

export type Theme = 'system' | 'light' | 'dark';

/** Also read by src/app.html, which applies the theme before the first paint. */
const STORAGE_KEY = 'preferences';
const MAX_RECENT_FOLDERS = 8;

type PreferenceStorage = Pick<Storage, 'getItem' | 'setItem'>;

interface Values {
	readonly theme: Theme;
	readonly sort: SortKey;
	readonly compact: boolean;
	/** Width of the details in pixels, or null for the usual one. */
	readonly detailsWidth: number | null;
	/** Whether to tell about finished downloads and errors. */
	readonly notifies: boolean;
	/** Folders used when adding Torrents, latest first. */
	readonly recentFolders: readonly string[];
}

/** Choices kept in this browser only. */
export class Preferences {
	#values = $state.raw<Values>(sanitize(null));
	readonly #storage: PreferenceStorage | null;

	constructor(storage: PreferenceStorage | null) {
		this.#storage = storage;
		this.#values = load(storage);
	}

	get theme(): Theme {
		return this.#values.theme;
	}
	set theme(theme: Theme) {
		this.#update({ theme });
	}

	get sort(): SortKey {
		return this.#values.sort;
	}
	set sort(sort: SortKey) {
		this.#update({ sort });
	}

	get compact(): boolean {
		return this.#values.compact;
	}
	set compact(compact: boolean) {
		this.#update({ compact });
	}

	get detailsWidth(): number | null {
		return this.#values.detailsWidth;
	}
	set detailsWidth(detailsWidth: number | null) {
		this.#update({ detailsWidth });
	}

	get notifies(): boolean {
		return this.#values.notifies;
	}
	set notifies(notifies: boolean) {
		this.#update({ notifies });
	}

	get recentFolders(): readonly string[] {
		return this.#values.recentFolders;
	}
	rememberFolder(folder: string): void {
		const others = this.recentFolders.filter((other) => other !== folder);
		this.#update({ recentFolders: [folder, ...others].slice(0, MAX_RECENT_FOLDERS) });
	}

	#update(change: Partial<Values>): void {
		this.#values = { ...this.#values, ...change };
		try {
			this.#storage?.setItem(STORAGE_KEY, JSON.stringify(this.#values));
		} catch {
			// Storage can be full or blocked; the choice then lasts until reload.
		}
	}
}

function load(storage: PreferenceStorage | null): Values {
	try {
		return sanitize(JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null'));
	} catch {
		return sanitize(null);
	}
}

/** Stored values may come from another version, or have been edited. */
function sanitize(stored: Partial<Record<keyof Values, unknown>> | null): Values {
	const { theme, sort, compact, detailsWidth, notifies, recentFolders } = stored ?? {};
	return {
		theme: theme === 'light' || theme === 'dark' ? theme : 'system',
		sort: SORT_KEYS.find((key) => key === sort) ?? 'state',
		compact: compact === true,
		detailsWidth:
			typeof detailsWidth === 'number' && Number.isFinite(detailsWidth) ? detailsWidth : null,
		notifies: notifies === true,
		recentFolders: Array.isArray(recentFolders)
			? recentFolders.filter((folder) => typeof folder === 'string')
			: []
	};
}
