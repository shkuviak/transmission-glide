import { beforeEach, describe, expect, it } from 'vitest';
import { aTorrent } from '../domain/torrent-fixture';
import type { Torrent } from '../domain/torrent';
import { Preferences } from './preferences.svelte';
import { Selection } from './selection.svelte';
import { TorrentView } from './torrent-view.svelte';

const torrents = ['a', 'b', 'c', 'd'].map((id) =>
	aTorrent({ id, name: id, labels: id === 'd' ? [] : ['linux'] })
);
const store: { all: Torrent[] } = $state({ all: torrents });
let view: TorrentView;
let selection: Selection;
const targets = () => selection.targets.map((torrent) => torrent.id).join('');

beforeEach(() => {
	store.all = torrents;
	view = new TorrentView(store, new Preferences(null));
	selection = new Selection(view);
});

it('targets the current torrent when nothing is selected', () => {
	selection.focus('b');
	expect(targets()).toBe('b');
	expect(selection.selected).toEqual([]);
});

describe('mouse', () => {
	it('adds with ctrl, taking the current torrent along', () => {
		selection.focus('a');
		selection.toggleFromCurrent('c');
		expect(targets()).toBe('ac');
		selection.toggleFromCurrent('c');
		expect(targets()).toBe('a');
	});

	it('replaces the range as the far end moves', () => {
		selection.focus('b');
		selection.extendTo('d');
		expect(targets()).toBe('bcd');
		selection.extendTo('a');
		expect(targets()).toBe('ab');
	});
});

describe('keyboard', () => {
	it('starts at the top and stops at the ends', () => {
		selection.move(1);
		expect(selection.current).toBe('a');
		selection.move(-1);
		expect(selection.current).toBe('a');
	});

	it('extends and shrinks from where it started', () => {
		selection.focus('b');
		selection.move(1, { extend: true });
		selection.move(1, { extend: true });
		expect(targets()).toBe('bcd');
		selection.move(-1, { extend: true });
		expect(targets()).toBe('bc');
	});

	it('clears in two steps', () => {
		selection.focus('a');
		selection.selectAll();
		selection.clear();
		expect(targets()).toBe('a');
		selection.clear();
		expect(targets()).toBe('');
	});
});

describe('hidden torrents', () => {
	it('are never targets, even before pruning', () => {
		selection.selectAll();
		view.narrow({ label: 'linux' });
		expect(targets()).toBe('abc');
		view.narrow({ search: 'zzz' });
		expect(targets()).toBe('');
	});

	it('do not come back selected', () => {
		selection.selectAll();
		view.narrow({ search: 'a' });
		selection.prune();
		view.showAll();
		expect(targets()).toBe('a');
	});

	it('are forgotten when the daemon no longer has them', () => {
		selection.focus('b');
		store.all = torrents.filter((torrent) => torrent.id !== 'b');
		expect(targets()).toBe('');
		selection.prune();
		expect(selection.current).toBeNull();
	});
});
