export type Theme = 'system' | 'light' | 'dark';

/** Also read by src/app.html, which applies the theme before the first paint. */
const STORAGE_KEY = 'preferences';

/** Choices kept in this browser only. */
export class Preferences {
	#theme = $state<Theme>('system');
	readonly #storage: Pick<Storage, 'getItem' | 'setItem'> | null;

	constructor(storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
		this.#storage = storage;
		this.#theme = readTheme(storage);
	}

	get theme(): Theme {
		return this.#theme;
	}

	set theme(theme: Theme) {
		this.#theme = theme;
		try {
			this.#storage?.setItem(STORAGE_KEY, JSON.stringify({ theme }));
		} catch {
			// Storage can be full or blocked; the choice then lasts until reload.
		}
	}
}

function readTheme(storage: Pick<Storage, 'getItem'> | null): Theme {
	try {
		const { theme } = JSON.parse(storage?.getItem(STORAGE_KEY) ?? '{}');
		return theme === 'light' || theme === 'dark' ? theme : 'system';
	} catch {
		return 'system';
	}
}
