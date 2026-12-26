import type { Command, CommandContext } from './command';
import { shortcutOf, type KeyPress } from './shortcut';

/** The one place that runs Commands, so that checks and error reporting are never skipped. */
export class CommandRegistry<Id extends string> {
	readonly ids: readonly Id[];
	readonly #commands: Readonly<Record<Id, Command>>;
	readonly #context: CommandContext;
	readonly #byShortcut = new Map<string, Id>();

	constructor(commands: Readonly<Record<Id, Command>>, context: CommandContext) {
		this.#commands = commands;
		this.#context = context;
		this.ids = Object.keys(commands) as Id[];
		for (const id of this.ids) {
			for (const shortcut of commands[id].shortcuts ?? []) {
				if (this.#byShortcut.has(shortcut))
					throw new Error(`Shortcut "${shortcut}" is used twice.`);
				this.#byShortcut.set(shortcut, id);
			}
		}
	}

	get(id: Id): Command {
		return this.#commands[id];
	}

	isEnabled(id: Id): boolean {
		return this.get(id).isEnabled?.(this.#context) ?? true;
	}

	async run(id: Id): Promise<void> {
		if (!this.isEnabled(id)) return;
		const command = this.get(id);
		try {
			await command.run(this.#context);
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			this.#context.notices.error(`${command.title} failed. ${reason}`);
		}
	}

	/** Returns whether the key press belongs to a Command, even a disabled one. */
	runShortcut(event: KeyPress): boolean {
		const shortcut = shortcutOf(event);
		const id = shortcut === null ? undefined : this.#byShortcut.get(shortcut);
		if (id === undefined) return false;
		void this.run(id);
		return true;
	}
}
