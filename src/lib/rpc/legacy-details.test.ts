import { beforeEach, describe, expect, it } from 'vitest';
import { createLegacyDaemon } from './legacy-daemon';
import type { Daemon } from './daemon';

let requests: { method: string; arguments: Record<string, unknown> }[];
let answer: { result: string; arguments?: unknown };
let daemon: Daemon;

beforeEach(() => {
	requests = [];
	answer = { result: 'success' };
	daemon = createLegacyDaemon({
		sessionId: 's1',
		async send(message) {
			requests.push(message as (typeof requests)[number]);
			return answer;
		}
	});
});

const sent = () => requests.at(-1)?.arguments;
const reply = (...torrents: unknown[]) =>
	void (answer = { result: 'success', arguments: { torrents } });

describe('reading', () => {
	it('combines both file lists', async () => {
		reply({
			files: [
				{ name: 'a/one', length: 10, bytesCompleted: 5 },
				{ name: 'a/two', length: 20, bytesCompleted: 0 }
			],
			fileStats: [
				{ wanted: true, priority: 1 },
				{ wanted: 0, priority: -1 }
			]
		});
		expect(await daemon.getFiles('h')).toEqual([
			{ index: 0, path: 'a/one', size: 10, downloadedSize: 5, wanted: true, priority: 'high' },
			{ index: 1, path: 'a/two', size: 20, downloadedSize: 0, wanted: false, priority: 'low' }
		]);
	});

	it('tells failed, successful and missing tracker contacts apart', async () => {
		const tracker = {
			id: 0,
			tier: 0,
			announce: 'https://a.example/announce',
			isBackup: false,
			announceState: 1,
			hasAnnounced: true,
			lastAnnounceSucceeded: true,
			lastAnnounceTimedOut: false,
			lastAnnounceResult: 'Success',
			lastAnnounceTime: 100,
			nextAnnounceTime: 200,
			seederCount: 7,
			leecherCount: -1
		};
		reply({
			trackerStats: [
				tracker,
				{ ...tracker, lastAnnounceSucceeded: false, lastAnnounceResult: 'Unregistered' },
				{ ...tracker, hasAnnounced: false, announceState: 0 }
			]
		});
		const [working, failing, idle] = await daemon.getTrackers('h');
		expect(working).toMatchObject({
			lastAnnounce: { at: new Date(100_000), problem: null },
			nextAnnounceAt: new Date(200_000),
			seeders: 7,
			downloaders: null
		});
		expect(failing?.lastAnnounce?.problem).toBe('Unregistered');
		expect(idle).toMatchObject({ lastAnnounce: null, nextAnnounceAt: null });
	});

	it('leaves out dates that never happened', async () => {
		reply({ sizeWhenDone: 100, leftUntilDone: 60, desiredAvailable: 10, doneDate: 0 });
		expect(await daemon.getFacts('h')).toMatchObject({ availability: 0.5, completedAt: null });
	});

	it('fails clearly when the torrent is gone', async () => {
		reply();
		await expect(daemon.getPeers('h')).rejects.toThrow('no longer has this torrent');
	});
});

describe('files', () => {
	it('changes only what is asked for', async () => {
		await daemon.changeFiles('h', [2, 3], { wanted: false });
		expect(sent()).toEqual({ ids: ['h'], 'files-unwanted': [2, 3] });
		await daemon.changeFiles('h', [2], { priority: 'high' });
		expect(sent()).toEqual({ ids: ['h'], 'priority-high': [2] });
	});
});

it('never sends an empty list, which would mean everything', async () => {
	await daemon.changeFiles('h', [], { wanted: false });
	await daemon.verify([]);
	await daemon.reannounce([]);
	await daemon.setLabels([], ['a']);
	await daemon.setOptions([], { priority: 'high' });
	await daemon.move([], '/data', { moveFiles: true });
	expect(await daemon.getOptions([])).toEqual([]);
	expect(await daemon.getMagnetLinks([])).toEqual([]);
	expect(requests).toEqual([]);
});

describe('options', () => {
	it('survives a round trip', async () => {
		const wire = {
			bandwidthPriority: 1,
			downloadLimited: true,
			downloadLimit: 500,
			uploadLimited: false,
			uploadLimit: 100,
			honorsSessionLimits: true,
			'peer-limit': 60,
			seedRatioMode: 1,
			seedRatioLimit: 2.5,
			seedIdleMode: 2,
			seedIdleLimit: 30,
			group: 'films'
		};
		reply(wire);
		const [options] = await daemon.getOptions(['h']);
		expect(options).toEqual({
			priority: 'high',
			downloadLimit: 500,
			uploadLimit: null,
			obeysGlobalLimits: true,
			maxPeers: 60,
			ratioLimit: 2.5,
			idleLimit: 'never',
			group: 'films'
		});
		await daemon.setOptions(['h'], options ?? {});
		const { uploadLimit: _off, seedIdleLimit: _never, ...rest } = wire;
		expect(sent()).toEqual({ ids: ['h'], ...rest });
	});

	it('mentions only what changes', async () => {
		await daemon.setOptions(['h'], { ratioLimit: 'global' });
		expect(sent()).toEqual({ ids: ['h'], seedRatioMode: 0 });
	});
});

it('explains a refused name', async () => {
	answer = { result: 'Invalid argument' };
	await expect(daemon.rename('h', 'a', 'b')).rejects.toThrow('already in use');
});
