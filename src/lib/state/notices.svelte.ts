export interface Notice {
	readonly id: number;
	readonly kind: 'info' | 'error';
	readonly message: string;
}

const VISIBLE_MS = { info: 3_000, error: 8_000 };

/** Short messages shown to the user for a few seconds. */
export class Notices {
	list = $state.raw<readonly Notice[]>([]);
	#nextId = 1;

	info(message: string): void {
		this.#add('info', message);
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

	#add(kind: Notice['kind'], message: string): void {
		const id = this.#nextId++;
		this.list = [...this.list, { id, kind, message }];
		setTimeout(() => this.dismiss(id), VISIBLE_MS[kind]);
	}
}
