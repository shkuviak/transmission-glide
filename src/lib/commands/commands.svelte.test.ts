import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DaemonSettings } from '../domain/settings';
import type { TorrentState } from '../domain/torrent';
import { aTorrent } from '../domain/torrent-fixture';
import { DaemonError } from '../rpc/errors';
import { Connection } from '../state/connection.svelte';
import { Notices } from '../state/notices.svelte';
import { Preferences } from '../state/preferences.svelte';
import { Dialogs } from '../state/dialogs.svelte';
import { Selection } from '../state/selection.svelte';
import { Settings } from '../state/settings.svelte';
import { TorrentDetails } from '../state/torrent-details.svelte';
import { TorrentStore } from '../state/torrent-store.svelte';
import { TorrentView } from '../state/torrent-view.svelte';
import { commands } from './commands';
import { CommandRegistry } from './registry';
import { describeShortcut, shortcutOf } from './shortcut';

const press = (key: string, modifiers = {}) => ({
	key,
	ctrlKey: false,
	metaKey: false,
	altKey: false,
	shiftKey: false,
	...modifiers
});

beforeEach(() => void vi.useFakeTimers());

async function setup(state: TorrentState = 'stopped') {
	const daemon = {
		start: vi.fn(async () => {}),
		stop: vi.fn(async () => {}),
		add: vi.fn(),
		remove: vi.fn(async () => {}),
		verify: vi.fn(async () => {}),
		reannounce: vi.fn(async () => {}),
		setLabels: vi.fn(async () => {}),
		moveInQueue: vi.fn(async () => {}),
		syncTorrents: vi.fn(async () => ({ kind: 'delta', updated: [], removed: [] }) as const),
		getSettings: vi.fn(async () => ({ isSlow: false }) as DaemonSettings),
		changeSettings: vi.fn(async () => {}),
		move: vi.fn(async () => {}),
		rename: vi.fn(async () => {}),
		getTorrents: vi.fn(async () => []),
		getFacts: vi.fn(),
		getFiles: vi.fn(),
		changeFiles: vi.fn(),
		getPeers: vi.fn(),
		getTrackers: vi.fn(),
		getMagnetLinks: vi.fn(async () => ['magnet:?a'])
	};
	const torrents = new TorrentStore(daemon);
	torrents.apply({ kind: 'full', torrents: [aTorrent({ id: 'a', state })] });
	const connection = new Connection(async () => {});
	await connection.pollNow();
	const preferences = new Preferences(null);
	const view = new TorrentView(torrents, preferences);
	const selection = new Selection(view);
	selection.current = 'a';
	const notices = new Notices();
	const context = {
		torrents,
		connection,
		selection,
		notices,
		settings: new Settings(daemon, notices),
		navigation: {
			isAtTorrents: true,
			goToTorrents: vi.fn(async () => {}),
			goToSettings: vi.fn(async () => {})
		},
		preferences,
		view,
		dialogs: new Dialogs(),
		details: new TorrentDetails(daemon),
		daemon,
		clipboard: { copy: vi.fn(async () => {}) }
	};
	return { daemon, context, registry: new CommandRegistry(commands, context) };
}

describe('torrent commands', () => {
	it('toggles according to the current state', async () => {
		const stopped = await setup('stopped');
		await stopped.registry.run('torrent.toggle');
		expect(stopped.daemon.start).toHaveBeenCalledWith(['a']);

		const seeding = await setup('seeding');
		await seeding.registry.run('torrent.toggle');
		expect(seeding.daemon.stop).toHaveBeenCalledWith(['a']);
	});

	it('offers only what makes sense for the state', async () => {
		const { registry } = await setup('stopped');
		expect(registry.isEnabled('torrent.start')).toBe(true);
		expect(registry.isEnabled('torrent.stop')).toBe(false);
	});

	it('asks before removing, and only opens the dialog', async () => {
		const { context, daemon, registry } = await setup();
		await registry.run('torrent.delete');
		expect(context.dialogs.current).toMatchObject({
			kind: 'remove',
			deleteFiles: true,
			torrents: [{ id: 'a' }]
		});
		expect(daemon.remove).not.toHaveBeenCalled();
	});

	it('does nothing without a target or a connection', async () => {
		const { context, daemon, registry } = await setup();
		context.connection.status = 'lost';
		await registry.run('torrent.start');
		context.connection.status = 'online';
		context.selection.current = null;
		await registry.run('torrent.start');
		expect(daemon.start).not.toHaveBeenCalled();
	});
});

describe('details commands', () => {
	it('steps back one thing at a time', async () => {
		const { context, registry } = await setup();
		context.details.isOpen = true;
		context.selection.toggle('a');
		await registry.run('app.back');
		expect(context.selection.selected).toEqual([]);
		expect(context.details.isOpen).toBe(true);
		await registry.run('app.back');
		expect(context.details.isOpen).toBe(false);
		expect(context.selection.current).toBe('a');
		await registry.run('app.back');
		expect(context.selection.current).toBeNull();
	});

	it('renames one torrent at a time, once its files are known', async () => {
		const { context, registry } = await setup();
		expect(registry.isEnabled('torrent.rename')).toBe(true);
		const b = aTorrent({ id: 'b', hasMetadata: false });
		context.torrents.apply({ kind: 'delta', updated: [b], removed: [] });
		context.selection.selectAll();
		expect(registry.isEnabled('torrent.rename')).toBe(false);
		context.selection.focus('b');
		expect(registry.isEnabled('torrent.rename')).toBe(false);
	});

	it('copies the magnet link', async () => {
		const { context, registry } = await setup();
		await registry.run('torrent.copyMagnet');
		expect(context.clipboard.copy).toHaveBeenCalledWith('magnet:?a');
	});

	it('copies each folder once', async () => {
		const { context, registry } = await setup();
		const folders = { a: '/films', b: '/films', c: '/audio' };
		context.torrents.apply({
			kind: 'full',
			torrents: Object.entries(folders).map(([id, folder]) => aTorrent({ id, name: id, folder }))
		});
		context.selection.selectAll();
		await registry.run('torrent.copyFolder');
		expect(context.clipboard.copy).toHaveBeenCalledWith('/films\n/audio');
	});
});

describe('away from the list', () => {
	it('leaves torrents alone, and goes back first', async () => {
		const { context, daemon, registry } = await setup();
		context.navigation.isAtTorrents = false;
		for (const key of [' ', '#', 'l', 'j', 'x']) registry.runShortcut(press(key));
		expect(daemon.start).not.toHaveBeenCalled();
		expect(context.dialogs.current).toBeNull();
		expect(context.selection.current).toBe('a');
		await registry.run('app.back');
		expect(context.navigation.goToTorrents).toHaveBeenCalled();
		expect(context.selection.current).toBe('a');
	});

	it('still toggles slow mode, once the settings are known', async () => {
		const { context, daemon, registry } = await setup();
		context.navigation.isAtTorrents = false;
		expect(registry.isEnabled('settings.toggleSlowMode')).toBe(false);
		await context.settings.refresh();
		await registry.run('settings.toggleSlowMode');
		expect(daemon.changeSettings).toHaveBeenCalledWith({ isSlow: true });
	});
});

describe('CommandRegistry', () => {
	it('tells the user when a command fails', async () => {
		const { context, daemon, registry } = await setup();
		daemon.start.mockRejectedValue(new DaemonError('unreachable', 'The daemon did not answer.'));
		await registry.run('torrent.start');
		expect(context.notices.list).toMatchObject([
			{ kind: 'error', message: 'Start failed. The daemon did not answer.' }
		]);
	});

	it('runs shortcuts and leaves other keys alone', async () => {
		const { daemon, registry } = await setup();
		expect(registry.runShortcut(press('q'))).toBe(false);
		expect(registry.runShortcut(press(' '))).toBe(true);
		expect(daemon.start).toHaveBeenCalled();
	});

	it('refuses two commands with the same shortcut', async () => {
		const { context } = await setup();
		const command = { title: '', shortcuts: ['x'], scope: 'app', run() {} } as const;
		expect(() => new CommandRegistry({ one: command, two: command }, context)).toThrow(
			'used twice'
		);
	});
});

it('names key presses', () => {
	expect(shortcutOf(press('?'))).toBe('?');
	expect(shortcutOf(press('K', { ctrlKey: true }))).toBe('Mod+k');
	expect(shortcutOf(press('k', { metaKey: true }))).toBe('Mod+k');
	expect(shortcutOf(press('x', { altKey: true }))).toBeNull();
	expect(shortcutOf(press('Shift'))).toBeNull();
	expect(shortcutOf(press('J', { shiftKey: true }))).toBe('J');
	expect(shortcutOf(press('ArrowDown', { shiftKey: true }))).toBe('Shift+ArrowDown');
});

it('describes shortcuts', () => {
	expect(describeShortcut('Mod+k', false)).toBe('Ctrl K');
	expect(describeShortcut('Mod+k', true)).toBe('⌘ K');
	expect(describeShortcut('j', false)).toBe('j');
	expect(describeShortcut('Shift+ArrowDown', false)).toBe('Shift ↓');
});
