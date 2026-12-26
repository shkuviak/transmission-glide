import type { DaemonSettings } from '../domain/settings';
import type { Daemon } from '../rpc/daemon';
import type { Notices } from './notices.svelte';

type Change = Partial<DaemonSettings>;

/** The Daemon's settings. Every change is saved at once, and can be undone. */
export class Settings {
	readonly #daemon: Pick<Daemon, 'getSettings' | 'changeSettings'>;
	readonly #notices: Notices;
	#reported = $state.raw<DaemonSettings | null>(null);
	/** Changes the Daemon has not confirmed, oldest first. */
	#expected = $state.raw<readonly Change[]>([]);
	/** Requests are numbered, so that a slow answer never replaces a newer one. */
	#requested = 0;
	#answered = 0;

	/** Null until loaded. */
	readonly value: DaemonSettings | null = $derived(
		this.#reported && Object.assign({}, this.#reported, ...this.#expected)
	);

	constructor(daemon: Pick<Daemon, 'getSettings' | 'changeSettings'>, notices: Notices) {
		this.#daemon = daemon;
		this.#notices = notices;
	}

	async refresh(): Promise<void> {
		const request = ++this.#requested;
		const reported = await this.#daemon.getSettings();
		if (request < this.#answered) return;
		this.#answered = request;
		this.#reported = reported;
	}

	/** Shows the result at once. Tells the user whether it was saved, and offers a way back. */
	async change(change: Change): Promise<void> {
		const before = this.value;
		if (before === null) return;
		const keys = Object.keys(change) as (keyof DaemonSettings)[];
		const previous: Change = Object.fromEntries(keys.map((key) => [key, before[key]]));
		await this.#notices.guard('Saving', async () => {
			await this.#save(change);
			this.#notices.info('Saved', {
				topic: 'settings',
				action: {
					label: 'Undo',
					run: () => void this.#notices.guard('Undo', () => this.#save(previous))
				}
			});
		});
	}

	async #save(change: Change): Promise<void> {
		this.#expected = [...this.#expected, change];
		try {
			await this.#daemon.changeSettings(change);
			await this.refresh();
		} finally {
			this.#expected = this.#expected.filter((other) => other !== change);
		}
	}
}
