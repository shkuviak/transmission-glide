import { commonOptions, type TorrentOptions } from '../domain/options';

/** What the user changes in the Options sheet. Only that is sent, so the rest stays as it was. */
export class OptionsForm {
	changes = $state.raw<Partial<TorrentOptions>>({});
	readonly #common: Partial<TorrentOptions>;

	constructor(all: readonly TorrentOptions[]) {
		this.#common = commonOptions(all);
	}

	/** Undefined when the Torrents differ and the user has not chosen yet. */
	get<Key extends keyof TorrentOptions>(key: Key): TorrentOptions[Key] | undefined {
		return key in this.changes ? this.changes[key] : this.#common[key];
	}

	set<Key extends keyof TorrentOptions>(key: Key, value: TorrentOptions[Key]): void {
		this.changes = { ...this.changes, [key]: value };
	}
}
