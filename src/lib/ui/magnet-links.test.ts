import { expect, it } from 'vitest';
import { linkToAdd } from './magnet-links';

it('finds the link the browser asked to open', () => {
	const magnet = 'magnet:?xt=urn:btih:abc&dn=a+b%20c';
	expect(linkToAdd(`#/?add=${encodeURIComponent(magnet)}`)).toBe(magnet);
	expect(linkToAdd(`#/?add=${magnet}`)).toBe(magnet);
	expect(linkToAdd('#/')).toBeNull();
	expect(linkToAdd('#/?add=https://example.org/a.torrent')).toBeNull();
});
