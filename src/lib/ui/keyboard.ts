import { describeShortcut } from '../commands/shortcut';

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);

export const shortcutText = (shortcut: string) => describeShortcut(shortcut, isMac);

export function isTextField(target: EventTarget | null): boolean {
	return (
		target instanceof HTMLElement &&
		(target.isContentEditable || target.matches('input, textarea, select'))
	);
}

/** Whether a key press is meant for the focused control rather than for our shortcuts. */
export function belongsToControl(event: KeyboardEvent): boolean {
	if (event.isComposing) return true;
	if (isTextField(event.target)) {
		// Only the palette is reachable while typing: Ctrl+A and friends edit text.
		return !((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k');
	}
	// An open menu uses letters to jump to an item, and Escape to close.
	if (event.target instanceof Element && event.target.closest('[role=menu]')) return true;
	// Space and Enter press buttons, except in the list, where they act on the Torrent.
	return (
		(event.key === ' ' || event.key === 'Enter') &&
		event.target instanceof Element &&
		event.target.closest('button, a, summary') !== null &&
		event.target.closest('[data-torrent-row]') === null
	);
}
