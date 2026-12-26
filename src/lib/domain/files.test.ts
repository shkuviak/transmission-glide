import { describe, expect, it } from 'vitest';
import { fileNameProblem, rootPathOf, toFileTree, type TorrentFile } from './files';

const aFile = (index: number, path: string, overrides: Partial<TorrentFile> = {}): TorrentFile => ({
	index,
	path,
	size: 100,
	downloadedSize: 50,
	wanted: true,
	priority: 'normal',
	...overrides
});

describe('toFileTree', () => {
	it('puts folders first and sorts names the way people count', () => {
		const files = ['show/e10.mkv', 'show/e2.mkv', 'show/subs/en.srt'].map((path, i) =>
			aFile(i, path)
		);
		const [root] = toFileTree(files);
		expect(root?.path).toBe('show');
		expect(root?.children?.map((node) => node.name)).toEqual(['subs', 'e2.mkv', 'e10.mkv']);
		expect(root?.children?.[0]?.children?.[0]).toMatchObject({
			path: 'show/subs/en.srt',
			children: null
		});
	});

	it('adds up sizes and tells when files differ', () => {
		const [root] = toFileTree([
			aFile(0, 'a/one', { wanted: false }),
			aFile(1, 'a/two', { priority: 'high' }),
			aFile(2, 'a/b/three')
		]);
		expect(root).toMatchObject({ size: 300, downloadedSize: 150, wanted: null, priority: null });
		expect(root?.children?.[0]).toMatchObject({ name: 'b', wanted: true, priority: 'normal' });
	});

	it('does not mix up folders that start alike', () => {
		const tree = toFileTree([aFile(0, 'a/x'), aFile(1, 'ab/x')]);
		expect(tree.map((node) => node.files.length)).toEqual([1, 1]);
	});
});

it('finds what holds the whole torrent', () => {
	expect(rootPathOf([aFile(0, 'show/e1.mkv')])).toBe('show');
	expect(rootPathOf([aFile(0, 'debian.iso')])).toBe('debian.iso');
	expect(rootPathOf([])).toBeNull();
});

it('refuses names the daemon would refuse', () => {
	expect(fileNameProblem('new name.iso')).toBeNull();
	for (const name of ['', '  ', 'a/b', '.', '..']) expect(fileNameProblem(name)).not.toBeNull();
});
