import { parseLabels } from '../domain/labels';
import { readMetainfo, type Metainfo } from '../domain/metainfo';
import {
	isTorrentLink,
	linkName,
	splitLinks,
	type AddOptions,
	type TorrentSource
} from '../domain/torrent-source';
import type { Priority } from '../domain/priority';
import type { TorrentStore } from './torrent-store.svelte';

/** A `.torrent` file waiting to be added, with the choice of what to download. */
export class PendingFile {
	readonly metainfo: Metainfo;
	readonly content: Uint8Array;
	wanted = $state<boolean[]>([]);

	constructor(content: Uint8Array) {
		this.content = content;
		this.metainfo = readMetainfo(content);
		this.wanted = this.metainfo.files.map(() => true);
	}

	get unwanted(): number[] {
		return this.wanted.flatMap((wanted, index) => (wanted ? [] : [index]));
	}

	get wantedSize(): number {
		return this.metainfo.files.reduce(
			(sum, file, index) => sum + (this.wanted[index] ? file.size : 0),
			0
		);
	}
}

export interface AddOutcome {
	readonly added: number;
	/** Names of Torrents the Daemon already had. */
	readonly duplicates: readonly string[];
	/** What could not be added, and why. These stay in the form. */
	readonly problems: readonly string[];
}

/** What the user has entered in the Add sheet. */
export class AddForm {
	links = $state('');
	files = $state.raw<readonly PendingFile[]>([]);
	folder = $state('');
	/** Separated by commas. */
	labels = $state('');
	priority = $state<Priority>('normal');
	start = $state(true);
	problems = $state.raw<readonly string[]>([]);
	isSubmitting = $state(false);

	readonly #torrents: Pick<TorrentStore, 'add'>;

	constructor(
		torrents: Pick<TorrentStore, 'add'>,
		initial: { links: string; folder: string; start?: boolean }
	) {
		this.#torrents = torrents;
		this.links = initial.links;
		this.folder = initial.folder;
		this.start = initial.start ?? true;
	}

	get isEmpty(): boolean {
		return this.files.length === 0 && splitLinks(this.links).length === 0;
	}

	async addFiles(files: Iterable<File>): Promise<void> {
		for (const file of files) {
			try {
				const pending = new PendingFile(new Uint8Array(await file.arrayBuffer()));
				this.files = [...this.files, pending];
			} catch (error) {
				this.problems = [...this.problems, `${file.name}: ${reasonOf(error)}`];
			}
		}
	}

	removeFile(file: PendingFile): void {
		this.files = this.files.filter((other) => other !== file);
	}

	/** Adds everything it can. What fails stays in the form, so the user can correct it. */
	async submit(): Promise<AddOutcome> {
		this.isSubmitting = true;
		const options: AddOptions = {
			folder: this.folder.trim(),
			labels: parseLabels(this.labels),
			priority: this.priority,
			start: this.start
		};
		let added = 0;
		const duplicates: string[] = [];
		const problems: string[] = [];
		const attempt = async (name: string, source: TorrentSource): Promise<boolean> => {
			try {
				const result = await this.#torrents.add(source, options);
				if (result.isDuplicate) duplicates.push(result.name);
				else added++;
				return true;
			} catch (error) {
				problems.push(`${name}: ${reasonOf(error)}`);
				return false;
			}
		};

		const failedLinks: string[] = [];
		for (const url of splitLinks(this.links)) {
			if (!isTorrentLink(url)) {
				problems.push(`${url}: not a magnet link or web address`);
				failedLinks.push(url);
			} else if (!(await attempt(linkName(url), { kind: 'link', url }))) {
				failedLinks.push(url);
			}
		}
		const failedFiles: PendingFile[] = [];
		for (const file of this.files) {
			const { content, metainfo, unwanted } = file;
			if (!(await attempt(metainfo.name, { kind: 'file', content, unwanted }))) {
				failedFiles.push(file);
			}
		}

		this.links = failedLinks.join('\n');
		this.files = failedFiles;
		this.problems = problems;
		this.isSubmitting = false;
		return { added, duplicates, problems };
	}
}

function reasonOf(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
