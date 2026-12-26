import { describe, expect, it } from 'vitest';
import { describeEvents, eventsBetween } from './events';
import { aTorrent } from './torrent-fixture';

const downloading = aTorrent({ id: 'a', name: 'a.iso', state: 'downloading', progress: 0.9 });
const seeding = { ...downloading, state: 'seeding', progress: 1 } as const;
const between = (before: typeof downloading, after: typeof downloading) =>
	eventsBetween(new Map([[before.id, before]]), [after]).map((event) => event.kind);

describe('eventsBetween', () => {
	it('notices a finished download and a new error', () => {
		expect(between(downloading, seeding)).toEqual(['completed']);
		expect(between(seeding, { ...seeding, error: 'gone' })).toEqual(['failed']);
	});

	it('says nothing about old news, new torrents or verified files', () => {
		expect(between(seeding, { ...seeding, uploadSpeed: 1 })).toEqual([]);
		expect(between({ ...seeding, error: 'a' }, { ...seeding, error: 'b' })).toEqual([]);
		expect(between({ ...downloading, state: 'verifying' }, seeding)).toEqual([]);
		expect(eventsBetween(new Map(), [seeding])).toEqual([]);
	});
});

it('sums up many events in one sentence', () => {
	const completed = { kind: 'completed', torrent: seeding } as const;
	const failed = { kind: 'failed', torrent: { ...seeding, error: 'no space' } } as const;
	expect(describeEvents([completed, failed])).toEqual([
		'“a.iso” is complete',
		'“a.iso” has an error: no space'
	]);
	expect(describeEvents([completed, completed])).toEqual(['2 torrents are complete']);
});
