import { expect, it } from 'vitest';
import {
	SETTINGS_FIELDS,
	toGroup,
	toSettings,
	toWireGroup,
	toWireSettings
} from './legacy-settings';

it('reads every setting, and unpacks the days', () => {
	const wire = Object.fromEntries(SETTINGS_FIELDS.map((name) => [name, `value of ${name}`]));
	const settings = toSettings({ ...wire, 'alt-speed-time-day': 0b1000010 });
	expect(settings.slowModeDays).toEqual([1, 6]);
	expect(settings.downloadFolder).toBe('value of download-dir');
	expect(new Set(SETTINGS_FIELDS).size).toBe(Object.keys(settings).length);
});

it('sends only what changes, including switching off', () => {
	expect(toWireSettings({ limitsUpload: false, slowModeDays: [0, 6] })).toEqual({
		'speed-limit-up-enabled': false,
		'alt-speed-time-day': 0b1000001
	});
});

it('survives a round trip of a group', () => {
	const group = { name: 'films', downloadLimit: 0, uploadLimit: null, obeysGlobalLimits: false };
	const wire = { 'speed-limit-up': 100, ...toWireGroup(group) };
	expect(toGroup(wire as Parameters<typeof toGroup>[0])).toEqual(group);
});
