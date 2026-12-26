import { expect, it } from 'vitest';
import { formatDuration } from './format';
import { fromClockTime, toClockTime } from './settings';

it('converts times of day', () => {
	expect(toClockTime(450)).toBe('07:30');
	expect(toClockTime(0)).toBe('00:00');
	expect(fromClockTime('23:59')).toBe(1439);
	expect(fromClockTime('24:00')).toBeNull();
	expect(fromClockTime('')).toBeNull();
});

it('writes durations with the two units that matter', () => {
	expect(formatDuration(30)).toBe('0 min');
	expect(formatDuration(3 * 3600 + 5 * 60)).toBe('3 h 5 min');
	expect(formatDuration(50 * 86_400 + 7200)).toBe('50 d 2 h');
});
