import { describe, expect, it } from 'vitest';
import { createMatcher, filterChoices, NO_FILTER } from './filter';
import { aTorrent } from './torrent-fixture';

const torrent = aTorrent({
	name: 'Debian 13 amd64.iso',
	state: 'seeding',
	labels: ['linux', 'iso'],
	trackers: ['debian'],
	folder: '/iso'
});
const matches = (filter: Partial<typeof NO_FILTER>) =>
	createMatcher({ ...NO_FILTER, ...filter })(torrent);

describe('createMatcher', () => {
	it('requires every group to match', () => {
		expect(matches({ label: 'linux', tracker: 'debian', folder: '/iso' })).toBe(true);
		expect(matches({ label: 'linux', tracker: 'ubuntu' })).toBe(false);
		expect(matches({ state: 'stopped', label: 'linux' })).toBe(false);
	});

	it('finds words in any order and any case', () => {
		expect(matches({ search: 'AMD64 debian' })).toBe(true);
		expect(matches({ search: 'debian arm' })).toBe(false);
		expect(matches({ search: '   ' })).toBe(true);
	});

	it('treats stalled and error as filters next to the states', () => {
		expect(matches({ state: 'stalled' })).toBe(true);
		expect(matches({ state: 'error' })).toBe(false);
	});
});

it('counts the choices, sorted by name', () => {
	const other = aTorrent({ labels: ['iso'], error: 'broken' });
	const { labels, states } = filterChoices([torrent, other]);
	expect(labels).toEqual([
		{ value: 'iso', count: 2 },
		{ value: 'linux', count: 1 }
	]);
	expect(states.find((choice) => choice.value === 'error')?.count).toBe(1);
});
