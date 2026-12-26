import { toFileTree, type FileChange, type TorrentFile } from '../domain/files';
import type { TorrentId } from '../domain/torrent';
import type { Daemon } from '../rpc/daemon';
import { LiveDetail } from './live-detail.svelte';

interface ExpectedChange {
	readonly indexes: ReadonlySet<number>;
	readonly change: FileChange;
}

/** The files of the Torrent on display, overlaid with changes the Daemon has not confirmed. */
export class TorrentFiles {
	readonly #daemon: Pick<Daemon, 'getFiles' | 'changeFiles'>;
	readonly #reported: LiveDetail<readonly TorrentFile[]>;
	#expected = $state.raw<readonly ExpectedChange[]>([]);

	/** Null until the first answer. */
	readonly tree = $derived.by(() => {
		const files = this.#reported.value;
		return files && toFileTree(files.map((file) => this.#withExpected(file)));
	});

	constructor(daemon: Pick<Daemon, 'getFiles' | 'changeFiles'>) {
		this.#daemon = daemon;
		this.#reported = new LiveDetail((id) => daemon.getFiles(id));
	}

	get problem(): string | null {
		return this.#reported.problem;
	}

	watch(id: TorrentId): () => void {
		this.#expected = [];
		return this.#reported.watch(id);
	}

	refresh(): Promise<void> {
		return this.#reported.refresh();
	}

	/** Shows the change at once, and drops it when the Daemon confirms or refuses. */
	async change(indexes: readonly number[], change: FileChange): Promise<void> {
		const { id } = this.#reported;
		if (id === null) return;
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- never changes
		const expected = { indexes: new Set(indexes), change };
		this.#expected = [...this.#expected, expected];
		try {
			await this.#daemon.changeFiles(id, indexes, change);
			await this.refresh();
		} finally {
			this.#expected = this.#expected.filter((other) => other !== expected);
		}
	}

	#withExpected(file: TorrentFile): TorrentFile {
		const changes = this.#expected
			.filter(({ indexes }) => indexes.has(file.index))
			.map(({ change }) => change);
		return changes.length > 0 ? Object.assign({}, file, ...changes) : file;
	}
}
