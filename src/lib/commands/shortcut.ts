export type KeyPress = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>;

/** The canonical name of a key press. `Mod` is Ctrl, or Cmd on a Mac. Null if it cannot be one. */
export function shortcutOf({ key, ctrlKey, metaKey, altKey, shiftKey }: KeyPress): string | null {
	if (altKey || ['Control', 'Meta', 'Shift', 'Alt', 'Dead'].includes(key)) return null;
	const base = key === ' ' ? 'Space' : key;
	// Shift already shows in a printed character, such as `?` or `J`.
	const name = shiftKey && base.length > 1 ? `Shift+${base}` : base;
	return ctrlKey || metaKey ? `Mod+${name.length === 1 ? name.toLowerCase() : name}` : name;
}

const SYMBOLS: Record<string, string> = {
	Escape: 'Esc',
	ArrowUp: '↑',
	ArrowDown: '↓'
};

/** How a shortcut is written on screen. */
export function describeShortcut(shortcut: string, isMac: boolean): string {
	return shortcut
		.split('+')
		.map((key) => {
			if (key === 'Mod') return isMac ? '⌘' : 'Ctrl';
			return SYMBOLS[key] ?? (key.length === 1 && shortcut !== key ? key.toUpperCase() : key);
		})
		.join(' ');
}
