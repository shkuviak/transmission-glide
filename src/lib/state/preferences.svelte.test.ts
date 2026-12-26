import { expect, it } from 'vitest';
import { Preferences } from './preferences.svelte';

function memory(initial?: string) {
	let value = initial ?? null;
	return { getItem: () => value, setItem: (_: string, next: string) => void (value = next) };
}

it('remembers the theme', () => {
	const storage = memory();
	new Preferences(storage).theme = 'dark';
	expect(new Preferences(storage).theme).toBe('dark');
});

it.each(['not json', 'null', '{"theme":"pink"}'])('ignores a damaged value: %s', (value) => {
	expect(new Preferences(memory(value)).theme).toBe('system');
});

it('works without storage', () => {
	const preferences = new Preferences(null);
	preferences.theme = 'light';
	expect(preferences.theme).toBe('light');
});

it('remembers recent folders, latest first and without repeats', () => {
	const storage = memory();
	const preferences = new Preferences(storage);
	for (const folder of ['/a', '/b', '/a']) preferences.rememberFolder(folder);
	expect(new Preferences(storage).recentFolders).toEqual(['/a', '/b']);
});
