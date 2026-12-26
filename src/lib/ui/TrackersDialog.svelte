<script lang="ts">
	import { trackerListProblem } from '../domain/tracker';
	import type { Dialog as OpenDialog } from '../state/dialogs.svelte';
	import { getApp } from './app';
	import FormDialog from './FormDialog.svelte';
	import { Textarea } from './kit/textarea';

	let { dialog }: { dialog: Extract<OpenDialog, { kind: 'trackers' }> } = $props();
	const { daemon, details } = getApp();

	/** Null until loaded: saving before that would remove every tracker. */
	let list = $state<string | null>(null);
	let loadProblem = $state<string | null>(null);
	const problem = $derived(list === null ? loadProblem : trackerListProblem(list));

	// Read once: a dialog is about one Torrent for as long as it is open.
	// svelte-ignore state_referenced_locally
	daemon.getTrackerList(dialog.torrent.id).then(
		(loaded) => (list = loaded.trim()),
		(error) => (loadProblem = error instanceof Error ? error.message : String(error))
	);

	async function save() {
		if (list === null) return;
		await daemon.setTrackerList(dialog.torrent.id, list.trim());
		await details.refresh();
	}
</script>

<FormDialog
	title="Trackers"
	subject={dialog.torrent.name}
	submitLabel="Save"
	canSubmit={list !== null && problem === null}
	onsubmit={save}
>
	<label class="grid gap-1.5">
		<span class="text-muted-foreground">
			One address per line. Leave a blank line before addresses that are only a fallback.
		</span>
		<Textarea
			bind:value={() => list ?? '', (text) => (list = text)}
			class="max-h-[45dvh] min-h-40 break-all"
			spellcheck={false}
			disabled={list === null}
			aria-invalid={problem !== null}
			aria-describedby="tracker-problem"
		/>
		<span id="tracker-problem" class="text-destructive wrap-anywhere empty:hidden">{problem}</span>
	</label>
</FormDialog>
