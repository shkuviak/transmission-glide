import type { Connection } from '../state/connection.svelte';
import type { Notices } from '../state/notices.svelte';
import type { Preferences } from '../state/preferences.svelte';
import type { Selection } from '../state/selection.svelte';
import type { TorrentStore } from '../state/torrent-store.svelte';

/** What a Command may read and change. */
export interface CommandContext {
	readonly torrents: TorrentStore;
	readonly selection: Selection;
	readonly connection: Connection;
	readonly preferences: Preferences;
	readonly notices: Notices;
}

export interface Command {
	readonly title: string;
	/** As written by `shortcutOf`, for example `j`, `Space` or `Mod+k`. */
	readonly shortcut?: string;
	isEnabled?(context: CommandContext): boolean;
	run(context: CommandContext): void | Promise<void>;
}
