/** What a `.torrent` file says it contains. */
export interface Metainfo {
	readonly name: string;
	readonly files: readonly { readonly path: string; readonly size: number }[];
}

type Bencode = number | Uint8Array | Bencode[] | Map<string, Bencode>;

const decoder = new TextDecoder();

/** Throws when the bytes are not a `.torrent` file. */
export function readMetainfo(bytes: Uint8Array): Metainfo {
	const root = new Reader(bytes).readAll();
	const info = root instanceof Map ? root.get('info') : undefined;
	if (!(info instanceof Map)) throw new Error('This is not a .torrent file.');
	const name = text(info.get('name.utf-8') ?? info.get('name')) ?? 'Unnamed';

	const files = info.get('files');
	if (Array.isArray(files)) return { name, files: files.map(readFile) };
	const length = info.get('length');
	// Files of a v2-only torrent are described differently; the Daemon still accepts it.
	return { name, files: typeof length === 'number' ? [{ path: name, size: length }] : [] };
}

function readFile(file: Bencode): { path: string; size: number } {
	const entry = file instanceof Map ? file : new Map<string, Bencode>();
	const path = entry.get('path.utf-8') ?? entry.get('path');
	const size = entry.get('length');
	return {
		path: Array.isArray(path) ? path.map((part) => text(part) ?? '?').join('/') : '?',
		size: typeof size === 'number' ? size : 0
	};
}

function text(value: Bencode | undefined): string | undefined {
	return ArrayBuffer.isView(value) ? decoder.decode(value) : undefined;
}

class Reader {
	#position = 0;
	readonly #bytes: Uint8Array;

	constructor(bytes: Uint8Array) {
		this.#bytes = bytes;
	}

	readAll(): Bencode {
		try {
			return this.#read(0);
		} catch (cause) {
			throw new Error('This is not a .torrent file.', { cause });
		}
	}

	#read(depth: number): Bencode {
		if (depth > 50) throw new Error('Nested too deeply');
		const marker = this.#peek();
		if (marker === 'i') {
			this.#position++;
			return this.#readNumber('e');
		}
		if (marker === 'l') {
			this.#position++;
			const list: Bencode[] = [];
			while (!this.#atEnd()) list.push(this.#read(depth + 1));
			return list;
		}
		if (marker === 'd') {
			this.#position++;
			const dictionary = new Map<string, Bencode>();
			while (!this.#atEnd()) {
				const key = decoder.decode(this.#readBytes());
				dictionary.set(key, this.#read(depth + 1));
			}
			return dictionary;
		}
		return this.#readBytes();
	}

	#peek(): string {
		const byte = this.#bytes[this.#position];
		if (byte === undefined) throw new Error('Unexpected end');
		return String.fromCharCode(byte);
	}

	/** Consumes the `e` that ends a list or dictionary, if it is next. */
	#atEnd(): boolean {
		if (this.#peek() !== 'e') return false;
		this.#position++;
		return true;
	}

	#readNumber(terminator: string): number {
		const end = this.#bytes.indexOf(terminator.charCodeAt(0), this.#position);
		const digits = end < 0 ? '' : decoder.decode(this.#bytes.subarray(this.#position, end));
		if (!/^-?\d+$/.test(digits)) throw new Error('Expected a number');
		this.#position = end + 1;
		return Number(digits);
	}

	#readBytes(): Uint8Array {
		const length = this.#readNumber(':');
		const start = this.#position;
		if (length < 0 || start + length > this.#bytes.length) throw new Error('Unexpected end');
		this.#position += length;
		return this.#bytes.subarray(start, this.#position);
	}
}
