/** Whether a key press is meant for the focused control rather than for our shortcuts. */
export function belongsToControl(event: KeyboardEvent): boolean {
	if (event.isComposing || !(event.target instanceof HTMLElement)) return event.isComposing;
	const { target } = event;
	if (target.isContentEditable || target.matches('input, textarea, select')) {
		return !(event.ctrlKey || event.metaKey);
	}
	// Space and Enter press buttons, except in the list, where they act on the Torrent.
	return (
		(event.key === ' ' || event.key === 'Enter') &&
		target.closest('button, a, summary') !== null &&
		target.closest('[data-torrent-row]') === null
	);
}
