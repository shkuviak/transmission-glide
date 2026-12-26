import { describeEvents, eventsBetween } from '../domain/events';
import type { Torrent, TorrentId } from '../domain/torrent';
import type { Notices } from './notices.svelte';
import type { Preferences } from './preferences.svelte';

/** A way to reach the user while the app is not on screen. */
export interface Notifier {
	/** Shows a notification, or returns false when that is not possible now. */
	show(message: string, onclick: () => void): boolean;
}

interface AlertsParts {
	readonly preferences: Pick<Preferences, 'notifies'>;
	readonly notices: Notices;
	readonly notifier: Notifier;
	/** Brings a Torrent into view. */
	readonly showTorrent: (id: TorrentId) => void;
}

/** Tells the user about finished downloads and new errors, if they want to know. */
export class Alerts {
	readonly #parts: AlertsParts;
	/** What we knew last time, or null when we have not been looking. */
	#known: ReadonlyMap<TorrentId, Torrent> | null = null;

	constructor(parts: AlertsParts) {
		this.#parts = parts;
	}

	check(torrents: readonly Torrent[]): void {
		const { preferences, notices, notifier, showTorrent } = this.#parts;
		if (!preferences.notifies) {
			this.#known = null;
			return;
		}
		const events = this.#known ? eventsBetween(this.#known, torrents) : [];
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- never observed
		this.#known = new Map(torrents.map((torrent) => [torrent.id, torrent]));
		const [first] = events;
		if (!first) return;
		const show = () => showTorrent(first.torrent.id);
		for (const message of describeEvents(events)) {
			if (!notifier.show(message, show)) {
				notices.info(message, { action: { label: 'Show', run: show } });
			}
		}
	}
}
