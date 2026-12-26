import { createContext } from 'svelte';
import { commands } from '../commands/commands';
import { CommandRegistry } from '../commands/registry';
import { createLegacyDaemon } from '../rpc/legacy-daemon';
import { createHttpTransport } from '../rpc/transport';
import { Connection } from '../state/connection.svelte';
import { DaemonStatus } from '../state/daemon-status.svelte';
import { Dialogs } from '../state/dialogs.svelte';
import { Notices } from '../state/notices.svelte';
import { Preferences } from '../state/preferences.svelte';
import { Selection } from '../state/selection.svelte';
import { SpeedHistory } from '../state/speed-history.svelte';
import { TorrentStore } from '../state/torrent-store.svelte';
import { TorrentView } from '../state/torrent-view.svelte';

export type App = ReturnType<typeof createApp>;

export const [getApp, setApp] = createContext<App>();

/** Builds every layer and connects them. The only place that knows which parts are used. */
export function createApp(rpcUrl: string, storage: Storage | null) {
	const daemon = createLegacyDaemon(createHttpTransport({ url: rpcUrl }));
	const torrents = new TorrentStore(daemon);
	const daemonStatus = new DaemonStatus(daemon);
	const speeds = new SpeedHistory();
	const preferences = new Preferences(storage);
	const view = new TorrentView(torrents, preferences);
	const selection = new Selection(view);
	const connection = new Connection(async () => {
		torrents.apply(await daemon.syncTorrents());
		speeds.record(torrents.all);
		void daemonStatus.refreshIfStale();
	});
	const parts = {
		torrents,
		view,
		selection,
		connection,
		preferences,
		notices: new Notices(),
		dialogs: new Dialogs()
	};
	return {
		...parts,
		speeds,
		daemonStatus,
		commands: new CommandRegistry(commands, parts),
		/** Null when the folder does not exist or the Daemon does not say. */
		getFreeSpace: (folder: string) => daemon.getFreeSpace(folder).catch(() => null)
	};
}

/**
 * The Daemon serves the app from `<rpc path>/web/` and its API from `<rpc path>/rpc`. A local web
 * server serves the app from `/` and forwards the usual API path.
 */
export function rpcUrlFor(pathname: string): string {
	const servedByDaemon = /^(.*\/)web\/[^/]*$/.exec(pathname);
	return servedByDaemon ? `${servedByDaemon[1]}rpc` : '/transmission/rpc';
}

/** Reading `localStorage` throws when the browser blocks site data. */
export function browserStorage(): Storage | null {
	try {
		return localStorage;
	} catch {
		return null;
	}
}
