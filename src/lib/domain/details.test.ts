import { expect, it } from 'vitest';
import { formatWhen } from './format';
import { applyLabelEdit, parseLabels } from './labels';
import { commonOptions, type TorrentOptions } from './options';
import { sortPeers, type Peer } from './peer';
import { trackerListProblem } from './tracker';

it('reads and edits labels without duplicates', () => {
	expect(parseLabels(' linux, iso ,,linux')).toEqual(['linux', 'iso']);
	expect(applyLabelEdit(['a', 'b'], { add: ['c', 'b'], remove: ['a'] })).toEqual(['b', 'c']);
});

it('accepts tracker lists with tiers and names the line that is wrong', () => {
	expect(trackerListProblem('https://a.example/announce\n\nudp://b.example:80')).toBeNull();
	expect(trackerListProblem('')).toBeNull();
	expect(trackerListProblem('https://a.example\nftp://b.example')).toContain('ftp://b.example');
	expect(trackerListProblem('https://')).not.toBeNull();
});

it('puts the busiest peers first', () => {
	const aPeer = (address: string, downloadSpeed: number, uploadSpeed: number): Peer => ({
		address,
		port: 1,
		client: '',
		progress: 0,
		downloadSpeed,
		uploadSpeed,
		isEncrypted: false
	});
	const peers = [aPeer('c', 0, 0), aPeer('b', 0, 0), aPeer('a', 1, 5)];
	expect(sortPeers(peers).map((peer) => peer.address)).toEqual(['a', 'b', 'c']);
});

it('keeps only the options that torrents share', () => {
	const options: TorrentOptions = {
		priority: 'normal',
		downloadLimit: null,
		uploadLimit: 50,
		obeysGlobalLimits: true,
		maxPeers: 60,
		ratioLimit: 'global',
		idleLimit: 30,
		group: ''
	};
	const common = commonOptions([options, { ...options, priority: 'high', idleLimit: 'never' }]);
	expect(common).not.toHaveProperty('priority');
	expect(common).not.toHaveProperty('idleLimit');
	expect(common).toMatchObject({ downloadLimit: null, uploadLimit: 50 });
});

it('says when something happens', () => {
	const now = new Date('2026-01-01T12:00:00Z');
	const after = (seconds: number) => formatWhen(new Date(now.getTime() + seconds * 1000), now);
	expect(after(2)).toBe('now');
	expect(after(300)).toBe('in 5 min');
	expect(after(-7200)).toBe('2 h ago');
	expect(after(-3 * 86_400)).toBe('3 d ago');
});
