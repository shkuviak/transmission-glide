import type { QueueMove } from '../domain/settings';
import type { Torrent } from '../domain/torrent';
import type { Command, CommandContext } from './command';

const isStopped = (torrent: Torrent) => torrent.state === 'stopped';
const isRunning = (torrent: Torrent) => !isStopped(torrent);
const ids = (torrents: readonly Torrent[]) => torrents.map((torrent) => torrent.id);

const isOnline = ({ connection }: CommandContext) => connection.isOnline;

/** True when the Daemon is reachable and some target satisfies the condition. */
const forTargets =
	(condition: (torrent: Torrent) => boolean = () => true) =>
	({ connection, selection }: CommandContext) =>
		connection.isOnline && selection.targets.some(condition);

/** For what makes sense for a single Torrent only. */
const forOneTarget =
	(condition: (torrent: Torrent) => boolean = () => true) =>
	(context: CommandContext) =>
		context.selection.targets.length === 1 && forTargets(condition)(context);

const queueCommand = (to: QueueMove, title: string) =>
	({
		title,
		scope: 'torrent',
		isEnabled: forTargets(),
		run: ({ torrents, selection }) => torrents.moveInQueue(ids(selection.targets), to)
	}) as const satisfies Command;

/** Every user action, once. Buttons, menus, shortcuts and the palette all read from here. */
export const commands = {
	'torrent.toggle': {
		title: 'Start or stop',
		shortcuts: ['Space'],
		scope: 'torrent',
		isEnabled: forTargets(),
		run({ torrents, selection: { targets } }) {
			// A mixed group stops first, so pressing twice brings everything to one state.
			return targets.every(isStopped)
				? torrents.start(ids(targets))
				: torrents.stop(ids(targets.filter(isRunning)));
		}
	},
	'torrent.start': {
		title: 'Start',
		scope: 'torrent',
		isEnabled: forTargets(isStopped),
		run: ({ torrents, selection }) => torrents.start(ids(selection.targets.filter(isStopped)))
	},
	'torrent.stop': {
		title: 'Stop',
		scope: 'torrent',
		isEnabled: forTargets(isRunning),
		run: ({ torrents, selection }) => torrents.stop(ids(selection.targets.filter(isRunning)))
	},
	'torrent.editLabels': {
		title: 'Edit labels',
		shortcuts: ['l'],
		scope: 'torrent',
		isEnabled: forTargets(),
		run: ({ dialogs, selection: { targets } }) =>
			dialogs.open({ kind: 'labels', torrents: targets })
	},
	'torrent.rename': {
		title: 'Rename',
		shortcuts: ['r', 'F2'],
		scope: 'torrent',
		// The Daemon renames files, so it needs to know them first.
		isEnabled: forOneTarget((torrent) => torrent.hasMetadata),
		run({ dialogs, selection: { targets } }) {
			const [torrent] = targets;
			if (torrent) dialogs.open({ kind: 'rename', torrent, path: null, name: torrent.name });
		}
	},
	'torrent.move': {
		title: 'Move to another folder',
		shortcuts: ['m'],
		scope: 'torrent',
		isEnabled: forTargets(),
		run: ({ dialogs, selection: { targets } }) => dialogs.open({ kind: 'move', torrents: targets })
	},
	'torrent.options': {
		title: 'Limits and priority',
		shortcuts: ['o'],
		scope: 'torrent',
		isEnabled: forTargets(),
		run: ({ dialogs, selection: { targets } }) =>
			dialogs.open({ kind: 'options', torrents: targets })
	},
	'torrent.editTrackers': {
		title: 'Edit trackers',
		scope: 'torrent',
		isEnabled: forOneTarget(),
		run({ dialogs, selection: { targets } }) {
			const [torrent] = targets;
			if (torrent) dialogs.open({ kind: 'trackers', torrent });
		}
	},
	'torrent.reannounce': {
		title: 'Ask trackers for more peers',
		scope: 'torrent',
		isEnabled: forTargets(isRunning),
		async run({ torrents, notices, selection: { targets } }) {
			await torrents.reannounce(ids(targets.filter(isRunning)));
			notices.info('Asked the trackers for more peers');
		}
	},
	'torrent.verify': {
		title: 'Verify files on disk',
		scope: 'torrent',
		isEnabled: forTargets((torrent) => torrent.hasMetadata),
		run: ({ torrents, selection: { targets } }) =>
			torrents.verify(ids(targets.filter((torrent) => torrent.hasMetadata)))
	},
	'torrent.queueTop': queueCommand('top', 'Move to the top of the queue'),
	'torrent.queueUp': queueCommand('up', 'Move up in the queue'),
	'torrent.queueDown': queueCommand('down', 'Move down in the queue'),
	'torrent.queueBottom': queueCommand('bottom', 'Move to the bottom of the queue'),
	'torrent.copyMagnet': {
		title: 'Copy magnet link',
		scope: 'torrent',
		isEnabled: forTargets(),
		async run({ daemon, clipboard, notices, selection: { targets } }) {
			const links = await daemon.getMagnetLinks(ids(targets));
			await clipboard.copy(links.join('\n'));
			notices.info(links.length === 1 ? 'Copied the magnet link' : `Copied ${links.length} links`);
		}
	},
	'torrent.copyFolder': {
		title: 'Copy folder path',
		scope: 'torrent',
		isEnabled: ({ selection }) => selection.targets.length > 0,
		async run({ clipboard, notices, selection: { targets } }) {
			const folders = [...new Set(targets.map((torrent) => torrent.folder))];
			await clipboard.copy(folders.join('\n'));
			notices.info(
				folders.length === 1 ? 'Copied the folder path' : `Copied ${folders.length} folder paths`
			);
		}
	},
	'torrent.remove': {
		title: 'Remove',
		shortcuts: ['#', 'Delete'],
		scope: 'torrent',
		isEnabled: forTargets(),
		run: ({ dialogs, selection: { targets } }) =>
			dialogs.open({ kind: 'remove', torrents: targets, deleteFiles: false })
	},
	'torrent.delete': {
		title: 'Delete with files',
		scope: 'torrent',
		isEnabled: forTargets(),
		run: ({ dialogs, selection: { targets } }) =>
			dialogs.open({ kind: 'remove', torrents: targets, deleteFiles: true })
	},
	'torrents.add': {
		title: 'Add torrents',
		shortcuts: ['a'],
		scope: 'app',
		isEnabled: isOnline,
		run: ({ dialogs }) => dialogs.open({ kind: 'add', links: '', files: [] })
	},
	'palette.open': {
		title: 'Command palette',
		shortcuts: ['Mod+k'],
		scope: 'app',
		run: ({ dialogs }) => dialogs.open({ kind: 'palette' })
	},
	'list.search': {
		title: 'Search torrents',
		shortcuts: ['/', 'Mod+f'],
		scope: 'app',
		async run({ view, navigation }) {
			await navigation.goToTorrents();
			view.wantsSearch = true;
		}
	},
	'list.showAll': {
		title: 'Clear filters and search',
		scope: 'app',
		isEnabled: ({ view, navigation }) => view.isFiltered && navigation.isAtTorrents,
		run: ({ view }) => view.showAll()
	},
	'list.next': {
		title: 'Next torrent',
		shortcuts: ['j', 'ArrowDown'],
		scope: 'list',
		run: ({ selection }) => selection.move(1)
	},
	'list.previous': {
		title: 'Previous torrent',
		shortcuts: ['k', 'ArrowUp'],
		scope: 'list',
		run: ({ selection }) => selection.move(-1)
	},
	'list.extendDown': {
		title: 'Extend selection down',
		shortcuts: ['J', 'Shift+ArrowDown'],
		scope: 'list',
		run: ({ selection }) => selection.move(1, { extend: true })
	},
	'list.extendUp': {
		title: 'Extend selection up',
		shortcuts: ['K', 'Shift+ArrowUp'],
		scope: 'list',
		run: ({ selection }) => selection.move(-1, { extend: true })
	},
	'list.select': {
		title: 'Select or deselect',
		shortcuts: ['x'],
		scope: 'list',
		isEnabled: ({ selection }) => selection.current !== null,
		run({ selection }) {
			if (selection.current !== null) selection.toggle(selection.current);
		}
	},
	'list.selectAll': {
		title: 'Select all shown torrents',
		shortcuts: ['Mod+a'],
		scope: 'list',
		run: ({ selection }) => selection.selectAll()
	},
	'app.back': {
		title: 'Go back, or clear the selection',
		shortcuts: ['Escape'],
		scope: 'app',
		run({ selection, details, navigation }) {
			if (!navigation.isAtTorrents) return navigation.goToTorrents();
			const showsDetails = details.isOpen && selection.current !== null;
			if (showsDetails && selection.selected.length === 0) details.isOpen = false;
			else selection.clear();
		}
	},
	'details.toggle': {
		title: 'Show or hide details',
		shortcuts: ['Enter'],
		scope: 'app',
		isEnabled: ({ navigation }) => navigation.isAtTorrents,
		run({ details }) {
			details.isOpen = !details.isOpen;
		}
	},
	'settings.open': {
		title: 'Settings and statistics',
		shortcuts: [','],
		scope: 'app',
		run: ({ navigation }) => navigation.goToSettings()
	},
	'settings.toggleSlowMode': {
		title: 'Slow mode on or off',
		shortcuts: ['s'],
		scope: 'app',
		isEnabled: ({ connection, settings }) => connection.isOnline && settings.value !== null,
		run: ({ settings }) => settings.change({ isSlow: !settings.value?.isSlow })
	},
	'view.toggleCompact': {
		title: 'Compact rows on or off',
		shortcuts: ['c'],
		scope: 'app',
		run({ preferences }) {
			preferences.compact = !preferences.compact;
		}
	},
	'theme.cycle': {
		title: 'Change theme',
		shortcuts: ['d'],
		scope: 'app',
		run({ preferences, notices }) {
			const next = { system: 'light', light: 'dark', dark: 'system' } as const;
			preferences.theme = next[preferences.theme];
			const { theme } = preferences;
			notices.info(`Theme: ${theme === 'system' ? 'auto, like the system' : theme}`, {
				topic: 'theme'
			});
		}
	},
	'help.open': {
		title: 'Keyboard shortcuts',
		shortcuts: ['?'],
		scope: 'app',
		run: ({ dialogs }) => dialogs.open({ kind: 'help' })
	},
	'connection.retry': {
		title: 'Reconnect now',
		scope: 'app',
		isEnabled: ({ connection }) => connection.status === 'lost',
		run: ({ connection }) => connection.pollNow()
	}
} as const satisfies Record<string, Command>;

export type CommandId = keyof typeof commands;
