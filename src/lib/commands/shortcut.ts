export type KeyPress = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>;

/** The canonical name of a key press. `Mod` is Ctrl, or Cmd on a Mac. Null if it cannot be one. */
export function shortcutOf({ key, ctrlKey, metaKey, altKey }: KeyPress): string | null {
	if (altKey || ['Control', 'Meta', 'Shift', 'Alt', 'Dead'].includes(key)) return null;
	const name = key === ' ' ? 'Space' : key;
	return ctrlKey || metaKey ? `Mod+${name.toLowerCase()}` : name;
}
