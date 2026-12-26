import { createContext } from 'svelte';
import type { Navigation } from '../commands/command';
import { commands } from '../commands/commands';
import { CommandRegistry } from '../commands/registry';
import type { TorrentId } from '../domain/torrent';
import type { Daemon } from '../rpc/daemon';
import { createLegacyDaemon } from '../rpc/legacy-daemon';
import { createHttpTransport } from '../rpc/transport';
import { Alerts } from '../state/alerts.svelte';
import { Connection } from '../state/connection.svelte';
import { DaemonStatus } from '../state/daemon-status.svelte';
import { Dialogs } from '../state/dialogs.svelte';
import { Notices } from '../state/notices.svelte';
import { Preferences } from '../state/preferences.svelte';
import { Selection } from '../state/selection.svelte';
import { Settings } from '../state/settings.svelte';
import { SpeedHistory } from '../state/speed-history.svelte';
import { TorrentDetails } from '../state/torrent-details.svelte';
import { TorrentStore } from '../state/torrent-store.svelte';
import { TorrentView } from '../state/torrent-view.svelte';
import { browserNotifier } from './browser-notifier';
import { copyText } from './clipboard';

type FormDaemon = Pick<
	Daemon,
	| 'getFreeSpace'
	| 'getMagnetLinks'
	| 'getOptions'
	| 'setOptions'
	| 'getTrackerList'
	| 'setTrackerList'
	| 'getGroups'
	| 'setGroup'
	| 'getStatistics'
	| 'isPortOpen'
	| 'updateBlocklist'
>;

export type App = ReturnType<typeof createApp>;

export const [getApp, setApp] = createContext<App>();

interface AppOptions {
	readonly rpcUrl: string;
	readonly storage: Storage | null;
	/** Whether the detail pane starts open. */
	readonly showDetails: boolean;
	readonly navigation: Navigation;
}

/** Builds every layer and connects them. The only place that knows which parts are used. */
export function createApp({ rpcUrl, storage, showDetails, navigation }: AppOptions) {
	const daemon = createLegacyDaemon(createHttpTransport({ url: rpcUrl }));
	const torrents = new TorrentStore(daemon);
	const notices = new Notices();
	const settings = new Settings(daemon, notices);
	const daemonStatus = new DaemonStatus(daemon, settings);
	const speeds = new SpeedHistory();
	const preferences = new Preferences(storage);
	const view = new TorrentView(torrents, preferences);
	const selection = new Selection(view);
	const details = new TorrentDetails(daemon);
	details.isOpen = showDetails;
	/** Brings a Torrent into view, even when a filter hides it. */
	async function showTorrent(id: TorrentId): Promise<void> {
		await navigation.goToTorrents();
		if (!view.visible.some((torrent) => torrent.id === id)) view.showAll();
		selection.focus(id);
		selection.revealRequests++;
	}
	const alerts = new Alerts({
		preferences,
		notices,
		notifier: browserNotifier,
		showTorrent: (id) => void showTorrent(id)
	});
	const connection = new Connection(async () => {
		torrents.apply(await daemon.syncTorrents());
		speeds.record(torrents.all);
		alerts.check(torrents.all);
		void daemonStatus.refreshIfStale();
		void details.refresh();
	});
	const parts = {
		torrents,
		view,
		selection,
		details,
		connection,
		preferences,
		notices,
		settings,
		navigation,
		dialogs: new Dialogs(),
		/** For requests whose answer nobody keeps, such as filling in a form. */
		daemon: daemon as FormDaemon,
		clipboard: { copy: copyText }
	};
	return {
		...parts,
		showTorrent,
		speeds,
		daemonStatus,
		commands: new CommandRegistry(commands, parts)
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
