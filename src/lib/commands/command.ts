import type { Daemon } from '../rpc/daemon';
import type { Connection } from '../state/connection.svelte';
import type { Dialogs } from '../state/dialogs.svelte';
import type { Notices } from '../state/notices.svelte';
import type { Preferences } from '../state/preferences.svelte';
import type { Selection } from '../state/selection.svelte';
import type { Settings } from '../state/settings.svelte';
import type { TorrentDetails } from '../state/torrent-details.svelte';
import type { TorrentStore } from '../state/torrent-store.svelte';
import type { TorrentView } from '../state/torrent-view.svelte';

/** Which part of the app is on screen. */
export interface Navigation {
	readonly isAtTorrents: boolean;
	goToTorrents(): Promise<void>;
	goToSettings(): Promise<void>;
}

/** What a Command may read and change. */
export interface CommandContext {
	readonly torrents: TorrentStore;
	readonly view: TorrentView;
	readonly selection: Selection;
	readonly details: TorrentDetails;
	readonly connection: Connection;
	readonly preferences: Preferences;
	readonly notices: Notices;
	readonly dialogs: Dialogs;
	readonly settings: Settings;
	readonly navigation: Navigation;
	readonly daemon: Pick<Daemon, 'getMagnetLinks'>;
	readonly clipboard: { copy(text: string): Promise<void> };
}

export interface Command {
	readonly title: string;
	/** As written by `shortcutOf`, for example `j`, `Space` or `Mod+k`. The first one is shown. */
	readonly shortcuts?: readonly string[];
	/**
	 * `torrent` acts on the targets, `list` moves around the list, `app` is everything else. The
	 * first two work only while the list is on screen: nobody should change what they cannot see.
	 */
	readonly scope: 'torrent' | 'list' | 'app';
	isEnabled?(context: CommandContext): boolean;
	run(context: CommandContext): void | Promise<void>;
}
