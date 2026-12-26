import { expect, it, vi } from 'vitest';
import type { TorrentSource } from '../domain/torrent-source';
import { DaemonError } from '../rpc/errors';
import { AddForm } from './add-form.svelte';

function setup(links = '') {
	const add = vi.fn(async (source: TorrentSource) => ({
		id: 'x',
		name: source.kind === 'link' ? source.url : 'file',
		isDuplicate: false
	}));
	return { add, form: new AddForm({ add }, { links, folder: ' /iso ' }) };
}

const torrentFile = (content: string, name = 'a.torrent') => new File([content], name);
const TWO_FILES = 'd4:infod5:filesld6:lengthi5e4:pathl1:aeed6:lengthi7e4:pathl1:beee4:name3:diree';

it('adds every link with the shared options', async () => {
	const { add, form } = setup('magnet:?a\n\nhttps://example.org/b.torrent');
	form.labels = ' linux, ,iso ';
	form.start = false;
	expect(await form.submit()).toEqual({ added: 2, duplicates: [], problems: [] });
	expect(add).toHaveBeenCalledTimes(2);
	expect(add).toHaveBeenCalledWith(
		{ kind: 'link', url: 'magnet:?a' },
		{ folder: '/iso', labels: ['linux', 'iso'], priority: 'normal', start: false }
	);
	expect(form.isEmpty).toBe(true);
});

it('keeps what failed, with the reason', async () => {
	const { add, form } = setup('magnet:?good\nnonsense\nmagnet:?dn=bad');
	add.mockImplementation(async (source) => {
		if (source.kind === 'link' && source.url.includes('bad')) {
			throw new DaemonError('rejected', 'invalid or corrupt torrent file');
		}
		return { id: 'x', name: 'x', isDuplicate: false };
	});
	const outcome = await form.submit();
	expect(outcome.added).toBe(1);
	expect(form.links).toBe('nonsense\nmagnet:?dn=bad');
	expect(form.problems).toEqual([
		'nonsense: not a magnet link or web address',
		'bad: invalid or corrupt torrent file'
	]);
	expect(form.isSubmitting).toBe(false);
});

it('reports duplicates apart from problems', async () => {
	const { add, form } = setup('magnet:?a');
	add.mockResolvedValue({ id: 'x', name: 'debian', isDuplicate: true });
	expect(await form.submit()).toEqual({ added: 0, duplicates: ['debian'], problems: [] });
});

it('lets the user choose files inside a .torrent file', async () => {
	const { add, form } = setup();
	await form.addFiles([torrentFile(TWO_FILES), torrentFile('oops', 'bad.torrent')]);
	expect(form.problems).toEqual(['bad.torrent: This is not a .torrent file.']);
	const [file] = form.files;
	expect(file?.metainfo.name).toBe('dir');
	expect(file?.wantedSize).toBe(12);
	if (file) file.wanted[0] = false;
	expect(file?.wantedSize).toBe(7);
	await form.submit();
	expect(add).toHaveBeenCalledWith(
		expect.objectContaining({ kind: 'file', unwanted: [0] }),
		expect.anything()
	);
});
