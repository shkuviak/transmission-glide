import type { BandwidthGroup } from '../domain/settings';
import type { Torrent } from '../domain/torrent';

export type Dialog =
	| { readonly kind: 'palette' }
	| { readonly kind: 'help' }
	| { readonly kind: 'add'; readonly links: string; readonly files: readonly File[] }
	| {
			readonly kind: 'remove';
			/** Fixed when the dialog opens: what the user confirms is what happens. */
			readonly torrents: readonly Torrent[];
			readonly deleteFiles: boolean;
	  }
	| {
			readonly kind: 'group';
			/** Null for a new one. */
			readonly group: BandwidthGroup | null;
	  }
	| { readonly kind: 'labels'; readonly torrents: readonly Torrent[] }
	| { readonly kind: 'move'; readonly torrents: readonly Torrent[] }
	| { readonly kind: 'options'; readonly torrents: readonly Torrent[] }
	| { readonly kind: 'trackers'; readonly torrent: Torrent }
	| {
			readonly kind: 'rename';
			readonly torrent: Torrent;
			/** The file or folder to rename, or null for the Torrent as a whole. */
			readonly path: string | null;
			readonly name: string;
	  };

/** The dialog on screen. There is never more than one. */
export class Dialogs {
	current = $state.raw<Dialog | null>(null);

	open(dialog: Dialog): void {
		this.current = dialog;
	}

	close(): void {
		this.current = null;
	}
}
