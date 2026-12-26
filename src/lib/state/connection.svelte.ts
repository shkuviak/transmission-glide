import { DaemonError } from '../rpc/errors';

export type ConnectionStatus = 'connecting' | 'online' | 'lost';

const VISIBLE_INTERVAL_MS = 2_000;
const HIDDEN_INTERVAL_MS = 15_000;
const MAX_RETRY_MS = 15_000;

/** Keeps calling `poll`, and turns its success or failure into a connection status. */
export class Connection {
	status = $state<ConnectionStatus>('connecting');
	error = $state.raw<DaemonError | null>(null);

	readonly #poll: () => Promise<void>;
	#running = false;
	#visible = true;
	#polling = false;
	#failures = 0;
	#timer: ReturnType<typeof setTimeout> | undefined;

	constructor(poll: () => Promise<void>) {
		this.#poll = poll;
	}

	get isOnline(): boolean {
		return this.status === 'online';
	}

	/** Returns a function that stops polling. */
	start(): () => void {
		this.#running = true;
		void this.pollNow();
		return () => {
			this.#running = false;
			clearTimeout(this.#timer);
		};
	}

	/** Polls less often while nobody is looking, and catches up as soon as someone is. */
	setVisible(visible: boolean): void {
		if (visible === this.#visible) return;
		this.#visible = visible;
		if (visible && this.#running) void this.pollNow();
	}

	async pollNow(): Promise<void> {
		if (this.#polling) return;
		clearTimeout(this.#timer);
		this.#polling = true;
		try {
			await this.#poll();
			this.#failures = 0;
			this.error = null;
			this.status = 'online';
		} catch (cause) {
			this.#failures++;
			this.error =
				cause instanceof DaemonError
					? cause
					: new DaemonError('protocol', 'The daemon sent something unexpected.', { cause });
			this.status = 'lost';
		} finally {
			this.#polling = false;
			// Retrying after a refused password would make the browser prompt again and again.
			if (this.#running && this.error?.kind !== 'unauthorized') {
				this.#timer = setTimeout(() => void this.pollNow(), this.#nextDelay());
			}
		}
	}

	#nextDelay(): number {
		if (!this.#visible) return HIDDEN_INTERVAL_MS;
		if (this.#failures === 0) return VISIBLE_INTERVAL_MS;
		return Math.min(VISIBLE_INTERVAL_MS * 2 ** (this.#failures - 1), MAX_RETRY_MS);
	}
}
