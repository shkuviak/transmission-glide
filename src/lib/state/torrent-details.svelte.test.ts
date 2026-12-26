import { describe, expect, it, vi } from 'vitest';
import type { TorrentFile } from '../domain/files';
import type { TorrentOptions } from '../domain/options';
import { LiveDetail } from './live-detail.svelte';
import { OptionsForm } from './options-form.svelte';
import { TorrentFiles } from './torrent-files.svelte';

function deferred<T>() {
	let resolve: (value: T) => void = () => {};
	const promise = new Promise<T>((done) => (resolve = done));
	return { promise, resolve };
}
const settled = () => new Promise((resolve) => setTimeout(resolve));

describe('LiveDetail', () => {
	it('asks only while something is watching', async () => {
		const fetch = vi.fn(async (id: string) => `facts of ${id}`);
		const detail = new LiveDetail(fetch);
		await detail.refresh();
		expect(fetch).not.toHaveBeenCalled();
		const stop = detail.watch('a');
		await settled();
		expect(detail.value).toBe('facts of a');
		stop();
		await detail.refresh();
		expect(fetch).toHaveBeenCalledTimes(1);
	});

	it('never shows an answer about another torrent', async () => {
		const slow = deferred<string>();
		const fetch = vi.fn(async (id: string) => `facts of ${id}`);
		fetch.mockReturnValueOnce(slow.promise);
		const detail = new LiveDetail(fetch);
		detail.watch('a')();
		detail.watch('b');
		await settled();
		slow.resolve('facts of a');
		await settled();
		expect(detail.value).toBe('facts of b');
	});

	it('ignores answers that arrive after a newer one', async () => {
		const slow = deferred<string>();
		const fetch = vi.fn(async () => 'new');
		fetch.mockReturnValueOnce(slow.promise);
		const detail = new LiveDetail(fetch);
		detail.watch('a');
		await detail.refresh();
		slow.resolve('old');
		await settled();
		expect(detail.value).toBe('new');
	});

	it('keeps the last value when a request fails, and recovers', async () => {
		const fetch = vi.fn(async () => 'fine');
		const detail = new LiveDetail(fetch);
		detail.watch('a');
		await settled();
		fetch.mockRejectedValueOnce(new Error('gone'));
		await detail.refresh();
		expect(detail).toMatchObject({ value: 'fine', problem: 'gone' });
		await detail.refresh();
		expect(detail.problem).toBeNull();
	});
});

describe('TorrentFiles', () => {
	const file: TorrentFile = {
		index: 4,
		path: 'one',
		size: 1,
		downloadedSize: 0,
		wanted: true,
		priority: 'normal'
	};

	async function setup() {
		const daemon = {
			getFiles: vi.fn(async (): Promise<TorrentFile[]> => [file]),
			changeFiles: vi.fn(async () => {})
		};
		const files = new TorrentFiles(daemon);
		files.watch('a');
		await settled();
		return { daemon, files };
	}

	it('shows a change at once, then what the daemon reports', async () => {
		const { daemon, files } = await setup();
		daemon.getFiles.mockResolvedValue([{ ...file, priority: 'low' }]);
		const done = files.change([4], { priority: 'high' });
		expect(files.tree?.[0]?.priority).toBe('high');
		await done;
		expect(daemon.changeFiles).toHaveBeenCalledWith('a', [4], { priority: 'high' });
		expect(files.tree?.[0]?.priority).toBe('low');
	});

	it('rolls back one refused change and keeps the other', async () => {
		const { daemon, files } = await setup();
		daemon.changeFiles.mockRejectedValueOnce(new Error('no'));
		daemon.changeFiles.mockReturnValueOnce(new Promise(() => {}));
		const refused = files.change([4], { wanted: false });
		void files.change([4], { priority: 'high' });
		expect(files.tree?.[0]).toMatchObject({ wanted: false, priority: 'high' });
		await expect(refused).rejects.toThrow('no');
		expect(files.tree?.[0]).toMatchObject({ wanted: true, priority: 'high' });
	});
});

it('sends only the options the user changed', () => {
	const options: TorrentOptions = {
		priority: 'normal',
		downloadLimit: 100,
		uploadLimit: null,
		obeysGlobalLimits: true,
		maxPeers: 60,
		ratioLimit: 'global',
		idleLimit: 'global',
		group: ''
	};
	const form = new OptionsForm([options, { ...options, priority: 'high' }]);
	expect(form.get('priority')).toBeUndefined();
	form.set('downloadLimit', null);
	expect(form.get('downloadLimit')).toBeNull();
	expect(form.changes).toEqual({ downloadLimit: null });
});
