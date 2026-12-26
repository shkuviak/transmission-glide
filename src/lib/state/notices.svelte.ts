export interface NoticeAction {
	readonly label: string;
	run(): void;
}

interface NoticeOptions {
	/** A new notice replaces the last one on the same topic. */
	readonly topic?: string;
	readonly action?: NoticeAction;
}

export interface Notice extends NoticeOptions {
	readonly id: number;
	readonly kind: 'info' | 'error';
	readonly message: string;
}

const VISIBLE_MS = { info: 3_000, error: 8_000 };
/** Long enough to notice, decide and reach the button. */
const VISIBLE_WITH_ACTION_MS = 8_000;

/** Short messages shown to the user for a few seconds. */
export class Notices {
	list = $state.raw<readonly Notice[]>([]);
	#nextId = 1;

	info(message: string, options?: NoticeOptions): void {
		this.#add('info', message, options);
	}

	error(message: string): void {
		this.#add('error', message);
	}

	/** Runs something and tells the user when it fails. */
	async guard(what: string, action: () => void | Promise<void>): Promise<void> {
		try {
			await action();
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			this.error(`${what} failed. ${reason}`);
		}
	}

	dismiss(id: number): void {
		this.list = this.list.filter((notice) => notice.id !== id);
	}

	#add(kind: Notice['kind'], message: string, { topic, action }: NoticeOptions = {}): void {
		const id = this.#nextId++;
		const others = this.list.filter((notice) => topic === undefined || notice.topic !== topic);
		this.list = [...others, { id, kind, message, topic, action }];
		setTimeout(() => this.dismiss(id), action ? VISIBLE_WITH_ACTION_MS : VISIBLE_MS[kind]);
	}
}
