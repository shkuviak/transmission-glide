<script lang="ts">
	import { fileNameProblem } from '../domain/files';
	import type { Dialog as OpenDialog } from '../state/dialogs.svelte';
	import { getApp } from './app';
	import FormDialog from './FormDialog.svelte';
	import { Input } from './kit/input';

	let { dialog }: { dialog: Extract<OpenDialog, { kind: 'rename' }> } = $props();
	const { details, torrents } = getApp();

	// Read once: where the user starts from.
	// svelte-ignore state_referenced_locally
	let name = $state(dialog.name);
	const problem = $derived(fileNameProblem(name));

	/** The part people usually change, without the extension. */
	function selectStem(event: FocusEvent & { currentTarget: HTMLInputElement }) {
		const dot = name.lastIndexOf('.');
		event.currentTarget.setSelectionRange(0, dot > 0 ? dot : name.length);
	}

	async function save() {
		await torrents.rename(dialog.torrent.id, name.trim(), dialog.path ?? undefined);
		await details.refresh();
	}
</script>

<FormDialog
	title="Rename"
	subject={dialog.path ?? dialog.torrent.name}
	submitLabel="Rename"
	canSubmit={problem === null && name.trim() !== dialog.name}
	onsubmit={save}
>
	<label class="grid gap-1.5">
		<span class="text-muted-foreground">New name, also used on disk</span>
		<Input
			bind:value={name}
			spellcheck={false}
			aria-invalid={problem !== null}
			aria-describedby="name-problem"
			onfocus={selectStem}
		/>
		<span id="name-problem" class="text-destructive empty:hidden">{problem}</span>
	</label>
</FormDialog>
