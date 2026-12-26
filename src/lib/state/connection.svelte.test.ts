import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DaemonError } from '../rpc/errors';
import { Connection } from './connection.svelte';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const after = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const offline = () => new DaemonError('unreachable', 'gone');

it('polls every two seconds while visible, until stopped', async () => {
	const poll = vi.fn(async () => {});
	const connection = new Connection(poll);
	expect(connection.status).toBe('connecting');
	const stop = connection.start();
	await after(4000);
	expect(connection.isOnline).toBe(true);
	expect(poll).toHaveBeenCalledTimes(3);
	stop();
	await after(60_000);
	expect(poll).toHaveBeenCalledTimes(3);
});

it('slows down while hidden and catches up when visible again', async () => {
	const poll = vi.fn(async () => {});
	const connection = new Connection(poll);
	connection.start();
	await after(0);
	connection.setVisible(false);
	await after(2000);
	poll.mockClear();
	await after(14_000);
	expect(poll).not.toHaveBeenCalled();
	connection.setVisible(true);
	expect(poll).toHaveBeenCalledTimes(1);
});

it('reports a lost daemon, retries ever less often, and recovers', async () => {
	const poll = vi.fn(async () => {}).mockRejectedValue(offline());
	const connection = new Connection(poll);
	connection.start();
	await after(0);
	expect(connection.status).toBe('lost');
	expect(connection.error?.kind).toBe('unreachable');
	await after(2000 + 4000);
	expect(poll).toHaveBeenCalledTimes(3);
	await after(7000);
	expect(poll).toHaveBeenCalledTimes(3);
	poll.mockResolvedValue();
	await after(1000);
	expect(connection).toMatchObject({ status: 'online', error: null });
});

it('never runs two polls at once', async () => {
	const poll = vi.fn(() => new Promise<void>(() => {}));
	const connection = new Connection(poll);
	connection.start();
	void connection.pollNow();
	await after(10_000);
	expect(poll).toHaveBeenCalledTimes(1);
});

it('waits for the user after a refused password', async () => {
	const poll = vi.fn(async () => {}).mockRejectedValue(new DaemonError('unauthorized', 'no'));
	const connection = new Connection(poll);
	connection.start();
	await after(60_000);
	expect(poll).toHaveBeenCalledTimes(1);
	poll.mockResolvedValue();
	await connection.pollNow();
	await after(2000);
	expect(connection.isOnline).toBe(true);
	expect(poll).toHaveBeenCalledTimes(3);
});
