import type { Torrent } from '../domain/torrent';
import type { Command, CommandContext } from './command';

const isStopped = (torrent: Torrent) => torrent.state === 'stopped';
const ids = (torrents: readonly Torrent[]) => torrents.map((torrent) => torrent.id);

/** True when the Daemon is reachable and some target satisfies the condition. */
const forTargets =
	(condition: (torrent: Torrent) => boolean = () => true) =>
	({ connection, selection }: CommandContext) =>
		connection.isOnline && selection.targets.some(condition);

/** Every user action, once. Buttons, menus, shortcuts and the palette all read from here. */
export const commands = {
	'torrent.toggle': {
		title: 'Start or stop',
		shortcut: 'Space',
		isEnabled: forTargets(),
		run({ torrents, selection: { targets } }) {
			// A mixed group stops first, so pressing twice brings everything to one state.
			return targets.every(isStopped)
				? torrents.start(ids(targets))
				: torrents.stop(ids(targets.filter((torrent) => !isStopped(torrent))));
		}
	},
	'torrent.start': {
		title: 'Start',
		isEnabled: forTargets(isStopped),
		run: ({ torrents, selection }) => torrents.start(ids(selection.targets.filter(isStopped)))
	},
	'torrent.stop': {
		title: 'Stop',
		isEnabled: forTargets((torrent) => !isStopped(torrent)),
		run: ({ torrents, selection }) =>
			torrents.stop(ids(selection.targets.filter((torrent) => !isStopped(torrent))))
	},
	'connection.retry': {
		title: 'Reconnect now',
		isEnabled: ({ connection }) => connection.status === 'lost',
		run: ({ connection }) => connection.pollNow()
	},
	'theme.cycle': {
		title: 'Change theme',
		shortcut: 'd',
		run({ preferences, notices }) {
			const next = { system: 'light', light: 'dark', dark: 'system' } as const;
			preferences.theme = next[preferences.theme];
			notices.info(`Theme: ${preferences.theme}`);
		}
	}
} as const satisfies Record<string, Command>;

export type CommandId = keyof typeof commands;
