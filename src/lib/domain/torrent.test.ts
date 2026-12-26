import { describe, expect, it } from 'vitest';
import { isStalled, stateAfterStart } from './torrent';
import { aTorrent } from './torrent-fixture';

describe('isStalled', () => {
	it('is true for a started torrent with no traffic', () => {
		expect(isStalled(aTorrent({ state: 'seeding' }))).toBe(true);
	});
	it('is false with traffic, or when the torrent is not started', () => {
		expect(isStalled(aTorrent({ state: 'seeding', uploadSpeed: 1 }))).toBe(false);
		expect(isStalled(aTorrent({ state: 'stopped' }))).toBe(false);
		expect(isStalled(aTorrent({ state: 'queued' }))).toBe(false);
	});
});

describe('stateAfterStart', () => {
	it('depends on whether the data is complete', () => {
		expect(stateAfterStart(aTorrent({ progress: 0.5 }))).toBe('downloading');
		expect(stateAfterStart(aTorrent({ progress: 1 }))).toBe('seeding');
	});
	it('downloads a magnet link that has no metadata yet', () => {
		expect(stateAfterStart(aTorrent({ progress: 1, hasMetadata: false }))).toBe('downloading');
	});
	it('leaves a torrent that is already running alone', () => {
		expect(stateAfterStart(aTorrent({ state: 'verifying' }))).toBe('verifying');
	});
});
