import { beforeEach, expect, it, vi } from 'vitest';
import { aTorrent } from '../domain/torrent-fixture';
import { Alerts } from './alerts.svelte';
import { Notices } from './notices.svelte';

beforeEach(() => void vi.useFakeTimers());

const before = aTorrent({ id: 'a', name: 'a.iso', state: 'downloading' });
const after = { ...before, state: 'seeding', progress: 1 } as const;

function setup({ canNotify = true } = {}) {
	const parts = {
		preferences: { notifies: true },
		notices: new Notices(),
		notifier: { show: vi.fn((_message: string, _onclick: () => void) => canNotify) },
		showTorrent: vi.fn()
	};
	return { ...parts, alerts: new Alerts(parts) };
}

it('notifies once, and leads to the torrent', () => {
	const { alerts, notifier, notices, showTorrent } = setup();
	alerts.check([before]);
	alerts.check([after]);
	alerts.check([after]);
	expect(notifier.show).toHaveBeenCalledTimes(1);
	expect(notices.list).toEqual([]);
	notifier.show.mock.calls[0]?.[1]();
	expect(showTorrent).toHaveBeenCalledWith('a');
});

it('falls back to a notice inside the app', () => {
	const { alerts, notices } = setup({ canNotify: false });
	alerts.check([before]);
	alerts.check([after]);
	expect(notices.list).toMatchObject([{ message: '“a.iso” is complete' }]);
});

it('stays quiet when switched off, and about what happened meanwhile', () => {
	const { alerts, notifier, preferences } = setup();
	alerts.check([before]);
	preferences.notifies = false;
	alerts.check([before]);
	preferences.notifies = true;
	alerts.check([after]);
	expect(notifier.show).not.toHaveBeenCalled();
});
