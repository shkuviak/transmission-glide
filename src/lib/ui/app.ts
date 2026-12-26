import { createContext } from 'svelte';
import { commands } from '../commands/commands';
import { CommandRegistry } from '../commands/registry';
import { createLegacyDaemon } from '../rpc/legacy-daemon';
import { createHttpTransport } from '../rpc/transport';
import { Connection } from '../state/connection.svelte';
import { DaemonStatus } from '../state/daemon-status.svelte';
import { Notices } from '../state/notices.svelte';
import { Preferences } from '../state/preferences.svelte';
import { Selection } from '../state/selection.svelte';
import { TorrentStore } from '../state/torrent-store.svelte';

export type App = ReturnType<typeof createApp>;

export const [getApp, setApp] = createContext<App>();

/** Builds every layer and connects them. The only place that knows which parts are used. */
export function createApp(rpcUrl: string, storage: Storage | null) {
	const daemon = createLegacyDaemon(createHttpTransport({ url: rpcUrl }));
	const torrents = new TorrentStore(daemon);
	const daemonStatus = new DaemonStatus(daemon);
	const connection = new Connection(async () => {
		torrents.apply(await daemon.syncTorrents());
		void daemonStatus.refreshIfStale();
	});
	const selection = new Selection(torrents);
	const preferences = new Preferences(storage);
	const notices = new Notices();
	const registry = new CommandRegistry(commands, {
		torrents,
		selection,
		connection,
		preferences,
		notices
	});
	return {
		torrents,
		daemonStatus,
		connection,
		selection,
		preferences,
		notices,
		commands: registry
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
