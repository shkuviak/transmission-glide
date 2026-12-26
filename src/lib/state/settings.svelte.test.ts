import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DaemonSettings } from '../domain/settings';
import { Notices } from './notices.svelte';
import { Settings } from './settings.svelte';

beforeEach(() => void vi.useFakeTimers());

async function setup() {
	let stored = { limitsDownload: false, downloadLimit: 100 } as DaemonSettings;
	const daemon = {
		getSettings: vi.fn(async () => stored),
		changeSettings: vi.fn(async (change: Partial<DaemonSettings>) => {
			stored = { ...stored, ...change };
		})
	};
	const notices = new Notices();
	const settings = new Settings(daemon, notices);
	await settings.refresh();
	return { daemon, notices, settings };
}

describe('Settings', () => {
	it('shows a change at once and offers to undo it', async () => {
		const { daemon, notices, settings } = await setup();
		const done = settings.change({ limitsDownload: true });
		expect(settings.value?.limitsDownload).toBe(true);
		await done;
		notices.list[0]?.action?.run();
		await vi.waitFor(() => expect(settings.value?.limitsDownload).toBe(false));
		expect(daemon.changeSettings).toHaveBeenLastCalledWith({ limitsDownload: false });
	});

	it('rolls back what the daemon refuses, without an undo', async () => {
		const { daemon, notices, settings } = await setup();
		daemon.changeSettings.mockRejectedValue(new Error('not absolute'));
		await settings.change({ downloadLimit: 5 });
		expect(settings.value?.downloadLimit).toBe(100);
		expect(notices.list).toMatchObject([{ kind: 'error', message: 'Saving failed. not absolute' }]);
	});

	it('keeps only the latest undo on screen', async () => {
		const { notices, settings } = await setup();
		await settings.change({ downloadLimit: 5 });
		await settings.change({ downloadLimit: 6 });
		expect(notices.list).toHaveLength(1);
		notices.list[0]?.action?.run();
		await vi.waitFor(() => expect(settings.value?.downloadLimit).toBe(5));
	});

	it('does nothing before the settings are known', async () => {
		const { daemon, notices } = await setup();
		await new Settings(daemon, notices).change({ downloadLimit: 5 });
		expect(daemon.changeSettings).not.toHaveBeenCalled();
	});
});
