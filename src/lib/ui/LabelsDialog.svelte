<script lang="ts">
	import { SvelteMap } from 'svelte/reactivity';
	import { parseLabels } from '../domain/labels';
	import type { Dialog as OpenDialog } from '../state/dialogs.svelte';
	import { getApp } from './app';
	import Checkbox from './Checkbox.svelte';
	import FormDialog from './FormDialog.svelte';
	import { Input } from './kit/input';
	import { subjectOf } from './names';

	let { dialog }: { dialog: Extract<OpenDialog, { kind: 'labels' }> } = $props();
	const { notices, torrents, view } = getApp();

	/** Only what the user changed, so that labels which differ stay different. */
	const choices = new SvelteMap<string, boolean>();
	let added = $state('');

	const labels = $derived(
		[
			...new Set([
				...view.choices.labels.map((choice) => choice.value),
				...dialog.torrents.flatMap((torrent) => torrent.labels)
			])
		].sort((a, b) => a.localeCompare(b))
	);

	function isChecked(label: string): boolean | null {
		const choice = choices.get(label);
		if (choice !== undefined) return choice;
		const count = dialog.torrents.filter((torrent) => torrent.labels.includes(label)).length;
		if (count === 0) return false;
		return count === dialog.torrents.length ? true : null;
	}

	function save() {
		const chosen = (wanted: boolean) =>
			[...choices].filter(([, isWanted]) => isWanted === wanted).map(([label]) => label);
		const edit = { add: [...chosen(true), ...parseLabels(added)], remove: chosen(false) };
		const ids = dialog.torrents.map((torrent) => torrent.id);
		// The list shows the result at once, so there is nothing to wait for here.
		void notices.guard('Edit labels', () => torrents.editLabels(ids, edit));
	}
</script>

<FormDialog
	title="Labels"
	subject={subjectOf(dialog.torrents)}
	submitLabel="Save"
	canSubmit={choices.size > 0 || parseLabels(added).length > 0}
	onsubmit={save}
>
	{#if labels.length > 0}
		<ul class="max-h-[40dvh] divide-y overflow-y-auto rounded-lg bg-muted px-3">
			{#each labels as label (label)}
				<li class="flex min-h-10 items-center gap-3">
					<Checkbox
						checked={isChecked(label)}
						{label}
						onchange={(checked) => choices.set(label, checked)}
					/>
					<span class="min-w-0 truncate" aria-hidden="true">{label}</span>
				</li>
			{/each}
		</ul>
	{/if}
	<label class="grid gap-1.5">
		<span class="text-muted-foreground">New labels, separated by commas</span>
		<Input bind:value={added} />
	</label>
</FormDialog>
