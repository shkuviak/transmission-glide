import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TorrentState } from '../domain/torrent';
import { aTorrent } from '../domain/torrent-fixture';
import { DaemonError } from '../rpc/errors';
import { Connection } from '../state/connection.svelte';
import { Notices } from '../state/notices.svelte';
import { Preferences } from '../state/preferences.svelte';
import { Dialogs } from '../state/dialogs.svelte';
import { Selection } from '../state/selection.svelte';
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
		getTorrents: vi.fn(async () => [])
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
		preferences,
		view,
		dialogs: new Dialogs()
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
