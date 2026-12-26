import { expect, it } from 'vitest';
import { formatPercent, formatRatio, formatSize, formatTimeLeft } from './format';

it.each([
	[0, '0 B'],
	[999, '999 B'],
	[1500, '1.5 KB'],
	[999_960, '1.0 MB'],
	[99_960_000, '100 MB'],
	[1.84e12, '1.8 TB']
])('formats %d bytes as %s', (bytes, text) => expect(formatSize(bytes)).toBe(text));

it('never rounds an incomplete torrent up to 100%', () => {
	expect(formatPercent(0.9999)).toBe('99%');
	expect(formatPercent(1)).toBe('100%');
});

it('formats missing and infinite ratios', () => {
	expect(formatRatio(null)).toBe('–');
	expect(formatRatio(Infinity)).toBe('∞');
	expect(formatRatio(1.5)).toBe('1.50');
});

it.each([
	[30, 'under a minute left'],
	[59.9 * 60, '1 h 0 min left'],
	[90 * 60, '1 h 30 min left'],
	[26 * 3600, '1 d 2 h left']
])('formats %d seconds as %s', (seconds, text) => expect(formatTimeLeft(seconds)).toBe(text));
