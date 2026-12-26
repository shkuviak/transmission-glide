import type { Daemon } from '../rpc/daemon';
import type { Settings } from './settings.svelte';

const REFRESH_INTERVAL_MS = 30_000;

/** Slow-moving facts about the Daemon that are not worth asking for on every poll. */
export class DaemonStatus {
	version = $state<string | null>(null);
	/** Bytes free in the download folder, or null when unknown. */
	freeSpace = $state<number | null>(null);

	readonly #daemon: Pick<Daemon, 'getVersion' | 'getFreeSpace'>;
	readonly #settings: Settings;
	readonly #now: () => number;
	#refreshedAt = -Infinity;

	constructor(
		daemon: Pick<Daemon, 'getVersion' | 'getFreeSpace'>,
		settings: Settings,
		now: () => number = Date.now
	) {
		this.#daemon = daemon;
		this.#settings = settings;
		this.#now = now;
	}

	/** Includes the settings: other clients and the slow mode schedule change them too. */
	async refreshIfStale(): Promise<void> {
		if (this.#now() - this.#refreshedAt < REFRESH_INTERVAL_MS) return;
		this.#refreshedAt = this.#now();
		try {
			await this.#settings.refresh();
			this.version = await this.#daemon.getVersion();
			const folder = this.#settings.value?.downloadFolder;
			this.freeSpace = folder ? await this.#daemon.getFreeSpace(folder) : null;
		} catch {
			// Not essential: the connection reports real outages, and we try again later.
			this.freeSpace = null;
		}
	}
}
