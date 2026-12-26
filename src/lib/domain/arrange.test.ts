import { expect, it } from 'vitest';
import { arrange } from './arrange';
import { aTorrent } from './torrent-fixture';

it('puts torrents with an error first and sorts within each group', () => {
	const torrents = [
		aTorrent({ id: 'c', name: 'c', state: 'stopped' }),
		aTorrent({ id: 'b', name: 'b', state: 'downloading' }),
		aTorrent({ id: 'z', name: 'z', state: 'stopped', error: 'x' }),
		aTorrent({ id: 'a', name: 'a', state: 'stopped' })
	];
	const { needsAttention, others } = arrange(torrents, 'state');
	expect(needsAttention.map((t) => t.id)).toEqual(['z']);
	expect(others.map((t) => t.id)).toEqual(['b', 'a', 'c']);
});

it('sorts unknown ratios last', () => {
	const torrents = [aTorrent({ id: 'none', ratio: null }), aTorrent({ id: 'zero', ratio: 0 })];
	expect(arrange(torrents, 'ratio').others.map((t) => t.id)).toEqual(['zero', 'none']);
});
