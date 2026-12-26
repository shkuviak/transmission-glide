<script lang="ts">
	import type { Dialog as OpenDialog } from '../state/dialogs.svelte';
	import { getApp } from './app';
	import FolderField from './FolderField.svelte';
	import FormDialog from './FormDialog.svelte';
	import { Switch } from './kit/switch';
	import { plural, subjectOf } from './names';

	let { dialog }: { dialog: Extract<OpenDialog, { kind: 'move' }> } = $props();
	const { notices, preferences, torrents } = getApp();

	// Read once: where the user starts from.
	// svelte-ignore state_referenced_locally
	let folder = $state(dialog.torrents[0]?.folder ?? '');
	let moveFiles = $state(true);
	const target = $derived(folder.trim());

	async function save() {
		const ids = dialog.torrents.map((torrent) => torrent.id);
		await torrents.move(ids, target, { moveFiles });
		preferences.rememberFolder(target);
		// The Daemon answers before it is done, and reports a failure on the Torrent itself.
		const count = plural(ids.length);
		notices.info(moveFiles ? `Moving ${count} to ${target}` : `${count} now in ${target}`);
	}
</script>

<FormDialog
	title="Move to another folder"
	subject={subjectOf(dialog.torrents)}
	submitLabel={moveFiles ? 'Move' : 'Use this folder'}
	canSubmit={dialog.torrents.some((torrent) => torrent.folder !== target)}
	onsubmit={save}
>
	<FolderField bind:value={folder} />
	<label class="flex items-center justify-between gap-4">
		<span>
			Move the files
			<span class="block text-muted-foreground">
				{moveFiles
					? 'The daemon moves them to the new folder.'
					: 'The files must already be in the new folder.'}
			</span>
		</span>
		<Switch bind:checked={moveFiles} />
	</label>
</FormDialog>
