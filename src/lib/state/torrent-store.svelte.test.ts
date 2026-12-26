import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import type { Torrent } from '../domain/torrent';
import { aTorrent } from '../domain/torrent-fixture';
import { DaemonError } from '../rpc/errors';
import { TorrentStore } from './torrent-store.svelte';

const a = aTorrent({ id: 'a', state: 'downloading', downloadSpeed: 5 });
const b = aTorrent({ id: 'b', state: 'stopped' });

function setup() {
	const daemon = {
		start: vi.fn(async () => {}),
		stop: vi.fn(async () => {}),
		add: vi.fn(async () => ({ id: 'n', name: 'new', isDuplicate: false })),
		remove: vi.fn(async () => {}),
		getTorrents: vi.fn(async (): Promise<Torrent[]> => [])
	};
	const store = new TorrentStore(daemon);
	store.apply({ kind: 'full', torrents: [a, b] });
	return { daemon, store };
}

const idsOf = (store: TorrentStore) => store.all.map((torrent) => torrent.id);

describe('apply', () => {
	it('drops torrents missing from a full list', () => {
		const { store } = setup();
		store.apply({ kind: 'full', torrents: [b] });
		expect(idsOf(store)).toEqual(['b']);
	});

	it('merges a delta and keeps the rest', () => {
		const { store } = setup();
		const c = aTorrent({ id: 'c' });
		store.apply({ kind: 'delta', updated: [{ ...a, name: 'renamed' }, c], removed: ['b'] });
		expect(idsOf(store)).toEqual(['a', 'c']);
		expect(store.get('a')?.name).toBe('renamed');
	});

	it('only re-runs what depends on the changed torrent', () => {
		const { store } = setup();
		const seen: string[] = [];
		const stop = $effect.root(() => {
			$effect(() => void seen.push(`a:${store.get('a')?.name}`));
			$effect(() => void seen.push(`b:${store.get('b')?.name}`));
		});
		flushSync();
		seen.length = 0;
		store.apply({ kind: 'delta', updated: [{ ...a, name: 'renamed' }], removed: [] });
		flushSync();
		expect(seen).toEqual(['a:renamed']);
		stop();
	});
});

describe('add and remove', () => {
	it('shows a new torrent without waiting for the next poll', async () => {
		const { daemon, store } = setup();
		daemon.getTorrents.mockResolvedValue([aTorrent({ id: 'n' })]);
		const options = { folder: '/', labels: [], priority: 'normal', start: true } as const;
		await store.add({ kind: 'link', url: 'magnet:?x' }, options);
		expect(store.get('n')).toBeDefined();
	});

	it('keeps torrents until the daemon confirms their removal', async () => {
		const { daemon, store } = setup();
		daemon.remove.mockRejectedValueOnce(new DaemonError('unreachable', 'gone'));
		await expect(store.remove(['a'], { deleteFiles: false })).rejects.toThrow();
		expect(idsOf(store)).toEqual(['a', 'b']);
		await store.remove(['a'], { deleteFiles: false });
		expect(idsOf(store)).toEqual(['b']);
	});
});

describe('start and stop', () => {
	it('shows the expected state at once, then what the daemon reports', async () => {
		const { daemon, store } = setup();
		daemon.getTorrents.mockResolvedValue([{ ...b, state: 'queued' }]);
		const done = store.start(['b']);
		expect(store.get('b')?.state).toBe('downloading');
		await done;
		expect(store.get('b')?.state).toBe('queued');
	});

	it('rolls back when the daemon refuses', async () => {
		const { daemon, store } = setup();
		daemon.stop.mockRejectedValue(new DaemonError('rejected', 'no'));
		const done = store.stop(['a']);
		expect(store.get('a')).toMatchObject({ state: 'stopped', downloadSpeed: 0 });
		await expect(done).rejects.toThrow('no');
		expect(store.get('a')).toEqual(a);
	});

	it('does not let an older request undo a newer one', async () => {
		const { daemon, store } = setup();
		let releaseStop = () => {};
		daemon.stop.mockReturnValue(new Promise((resolve) => (releaseStop = resolve)));
		daemon.start.mockReturnValue(new Promise(() => {}));
		const stopped = store.stop(['a']);
		void store.start(['a']);
		releaseStop();
		await stopped;
		expect(store.get('a')?.state).toBe('downloading');
	});
});
