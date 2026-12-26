import type { TorrentId } from '../domain/torrent';

/** One part of a Torrent's details, kept up to date for as long as something displays it. */
export class LiveDetail<T> {
	/** Null until the first answer. */
	value = $state.raw<T | null>(null);
	/** Why the last request failed, or null. */
	problem = $state<string | null>(null);

	readonly #fetch: (id: TorrentId) => Promise<T>;
	#id: TorrentId | null = null;
	/** Requests are numbered, so that a slow answer never replaces a newer one. */
	#requested = 0;
	#answered = 0;

	constructor(fetch: (id: TorrentId) => Promise<T>) {
		this.#fetch = fetch;
	}

	/** The Torrent being watched, or null. */
	get id(): TorrentId | null {
		return this.#id;
	}

	/** Returns a function that stops watching. */
	watch(id: TorrentId): () => void {
		this.#id = id;
		this.#answered = this.#requested;
		this.value = null;
		this.problem = null;
		void this.refresh();
		return () => {
			this.#id = null;
			this.#answered = this.#requested;
		};
	}

	/** Does nothing unless something is watching. */
	async refresh(): Promise<void> {
		if (this.#id === null) return;
		const request = ++this.#requested;
		try {
			const value = await this.#fetch(this.#id);
			if (request <= this.#answered) return;
			this.#answered = request;
			this.value = value;
			this.problem = null;
		} catch (error) {
			if (request <= this.#answered) return;
			this.#answered = request;
			this.problem = error instanceof Error ? error.message : String(error);
		}
	}
}
