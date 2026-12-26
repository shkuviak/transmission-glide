/** Browsers let a site open links only over HTTPS and on localhost. */
export const canOpenMagnetLinks = window.isSecureContext && 'registerProtocolHandler' in navigator;

/** Asks the browser to open magnet links here. The user confirms or refuses in the browser. */
export function openMagnetLinksHere(): void {
	const { origin, pathname } = window.location;
	// After the `#`, so that the link is not sent to the web server.
	navigator.registerProtocolHandler('magnet', `${origin}${pathname}#/?add=%s`);
}

/** The magnet link that the browser asked us to open, or null. */
export function linkToAdd(hash: string): string | null {
	// The router may already have decoded the address, so the link's own `?` and `&` can be bare.
	const text = /\?add=(\S+)$/.exec(hash)?.[1] ?? '';
	const link = /^magnet%3A/i.test(text) ? decodeURIComponent(text) : text;
	return /^magnet:\?\S+$/i.test(link) ? link : null;
}
