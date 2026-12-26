import type { Priority } from './priority';

export interface TorrentFile {
	/** Position in the Torrent, which is how the Daemon refers to a file. */
	readonly index: number;
	/** Relative to the Torrent's folder, with `/` between parts. */
	readonly path: string;
	readonly size: number;
	readonly downloadedSize: number;
	readonly wanted: boolean;
	readonly priority: Priority;
}

/** Something to change on some files. */
export type FileChange = Partial<Pick<TorrentFile, 'wanted' | 'priority'>>;

export interface FileNode {
	readonly name: string;
	readonly path: string;
	/** Null for a file. */
	readonly children: readonly FileNode[] | null;
	/** The file itself, or every file below a folder. */
	readonly files: readonly TorrentFile[];
	readonly size: number;
	readonly downloadedSize: number;
	/** Null when the files below differ. */
	readonly wanted: boolean | null;
	readonly priority: Priority | null;
}

/** Arranges files in folders. Folders come first, then everything goes by name. */
export function toFileTree(files: readonly TorrentFile[]): readonly FileNode[] {
	return toNodes(files, '');
}

/**
 * Splits a long name so that its end, with the extension, can stay visible when there is no room for
 * all of it.
 */
export function splitFileName(name: string): { start: string; end: string } {
	const END_LENGTH = 12;
	// Not `slice` on the string, which could cut an emoji in half.
	const characters = [...name];
	if (characters.length <= END_LENGTH * 2) return { start: name, end: '' };
	return {
		start: characters.slice(0, -END_LENGTH).join(''),
		end: characters.slice(-END_LENGTH).join('')
	};
}

export interface FileLine {
	readonly node: FileNode;
	readonly depth: number;
}

/** What a tree looks like as lines on screen, without what is inside closed folders. */
export function toFileLines(
	nodes: readonly FileNode[],
	isOpen: (node: FileNode, depth: number) => boolean,
	depth = 0
): FileLine[] {
	return nodes.flatMap((node) => [
		{ node, depth },
		...(node.children && isOpen(node, depth) ? toFileLines(node.children, isOpen, depth + 1) : [])
	]);
}

/** The file or folder that holds everything in a Torrent, or null without files. */
export function rootPathOf(files: readonly TorrentFile[]): string | null {
	return files[0]?.path.split('/')[0] ?? null;
}

function toNodes(files: readonly TorrentFile[], prefix: string): FileNode[] {
	const folders = new Map<string, TorrentFile[]>();
	const nodes: FileNode[] = [];
	for (const file of files) {
		const [name = '', ...rest] = file.path.slice(prefix.length).split('/');
		if (rest.length === 0) {
			nodes.push(toNode(name, file.path, null, [file]));
			continue;
		}
		const siblings = folders.get(name);
		if (siblings) siblings.push(file);
		else folders.set(name, [file]);
	}
	for (const [name, below] of folders) {
		const path = prefix + name;
		nodes.push(toNode(name, path, toNodes(below, `${path}/`), below));
	}
	return nodes.sort(
		(a, b) =>
			Number(a.children === null) - Number(b.children === null) || collator.compare(a.name, b.name)
	);
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

function toNode(
	name: string,
	path: string,
	children: readonly FileNode[] | null,
	files: readonly TorrentFile[]
): FileNode {
	return {
		name,
		path,
		children,
		files,
		size: files.reduce((sum, file) => sum + file.size, 0),
		downloadedSize: files.reduce((sum, file) => sum + file.downloadedSize, 0),
		wanted: commonValue(files.map((file) => file.wanted)),
		priority: commonValue(files.map((file) => file.priority))
	};
}

/** The value all items share, or null when they differ. */
function commonValue<T>(values: readonly T[]): T | null {
	const [first] = values;
	return first !== undefined && values.every((value) => value === first) ? first : null;
}

/** Why a file or folder cannot get this name, or null when it can. */
export function fileNameProblem(name: string): string | null {
	if (name.trim() === '') return 'Enter a name.';
	if (name.includes('/')) return 'A name can’t contain “/”.';
	if (name === '.' || name === '..') return `“${name}” is not a possible name.`;
	return null;
}
