import type { Daemon, DaemonInfo } from '../rpc/daemon';

const REFRESH_INTERVAL_MS = 30_000;

/** Slow-moving facts about the Daemon that are not worth asking for on every poll. */
export class DaemonStatus {
	info = $state.raw<DaemonInfo | null>(null);
	/** Bytes free in the download folder, or null when unknown. */
	freeSpace = $state<number | null>(null);

	readonly #daemon: Pick<Daemon, 'getInfo' | 'getFreeSpace'>;
	readonly #now: () => number;
	#refreshedAt = -Infinity;

	constructor(daemon: Pick<Daemon, 'getInfo' | 'getFreeSpace'>, now: () => number = Date.now) {
		this.#daemon = daemon;
		this.#now = now;
	}

	async refreshIfStale(): Promise<void> {
		if (this.#now() - this.#refreshedAt < REFRESH_INTERVAL_MS) return;
		this.#refreshedAt = this.#now();
		try {
			this.info = await this.#daemon.getInfo();
			this.freeSpace = await this.#daemon.getFreeSpace(this.info.downloadFolder);
		} catch {
			// Not essential: the connection reports real outages, and we try again later.
			this.freeSpace = null;
		}
	}
}
