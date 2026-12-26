import { expect, it } from 'vitest';
import { readMetainfo } from './metainfo';

const bytes = (text: string) => new TextEncoder().encode(text);

it('reads a torrent with one file', () => {
	expect(readMetainfo(bytes('d4:infod6:lengthi42e4:name5:a.isoee'))).toEqual({
		name: 'a.iso',
		files: [{ path: 'a.iso', size: 42 }]
	});
});

it('reads a torrent with folders and non-ASCII names', () => {
	const file = 'd6:lengthi7e4:pathl3:sub6:é.txtee';
	expect(readMetainfo(bytes(`d4:infod5:filesl${file}e4:name3:diree`))).toEqual({
		name: 'dir',
		files: [{ path: 'sub/é.txt', size: 7 }]
	});
});

it.each([
	'',
	'hello',
	'<html>',
	'd4:info',
	'd3:fooi1ee',
	'i5e',
	'd4:infod4:name99:aee',
	'l'.repeat(1e5)
])('rejects anything else (%#)', (content) =>
	expect(() => readMetainfo(bytes(content))).toThrow('not a .torrent file')
);
