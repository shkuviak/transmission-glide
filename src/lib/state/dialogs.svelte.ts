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
