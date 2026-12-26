/** Something the Daemon can turn into a Torrent. */
export type TorrentSource =
	| { readonly kind: 'link'; readonly url: string }
	| {
			readonly kind: 'file';
			readonly content: Uint8Array;
			/** Positions of files not to download. */
			readonly unwanted: readonly number[];
	  };

export type Priority = 'low' | 'normal' | 'high';

export interface AddOptions {
	readonly folder: string;
	readonly labels: readonly string[];
	readonly priority: Priority;
	readonly start: boolean;
}

export function isTorrentLink(text: string): boolean {
	return /^(magnet:\?|https?:\/\/)\S+$/i.test(text);
}

/** One link per line; blank lines are ignored. */
export function splitLinks(text: string): string[] {
	return text
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean);
}

/** A readable name for a link: a magnet's display name, or the last part of a URL. */
export function linkName(link: string): string {
	try {
		const url = new URL(link);
		const name =
			url.searchParams.get('dn') ?? decodeURIComponent(url.pathname.split('/').pop() ?? '');
		return name || link;
	} catch {
		return link;
	}
}
