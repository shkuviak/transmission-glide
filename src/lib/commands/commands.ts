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
		run: ({ view }) => void view.searchRequests++
	},
	'list.showAll': {
		title: 'Clear filters and search',
		scope: 'app',
		isEnabled: ({ view }) => view.isFiltered,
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
	'list.clearSelection': {
		title: 'Clear selection',
		shortcuts: ['Escape'],
		scope: 'list',
		run: ({ selection }) => selection.clear()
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
			notices.info(`Theme: ${preferences.theme}`);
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
