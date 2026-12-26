import { expect, it } from 'vitest';
import { isTorrentLink, linkName, splitLinks } from './torrent-source';

it('recognises links', () => {
	expect(isTorrentLink('magnet:?xt=urn:btih:abc')).toBe(true);
	expect(isTorrentLink('https://example.org/a.torrent')).toBe(true);
	expect(isTorrentLink('hello world')).toBe(false);
	expect(isTorrentLink('javascript:alert(1)')).toBe(false);
});

it('splits lines and drops blanks', () => {
	expect(splitLinks(' a \r\n\n b')).toEqual(['a', 'b']);
});

it('names links', () => {
	expect(linkName('magnet:?xt=urn:btih:abc&dn=Big+Buck%20Bunny')).toBe('Big Buck Bunny');
	expect(linkName('https://example.org/x/a%20b.torrent')).toBe('a b.torrent');
	expect(linkName('nonsense')).toBe('nonsense');
	expect(linkName('https://example.org/%E0%A4%A')).toBe('https://example.org/%E0%A4%A');
});
