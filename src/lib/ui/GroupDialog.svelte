<script lang="ts">
	import type { Dialog as OpenDialog } from '../state/dialogs.svelte';
	import { getApp } from './app';
	import Checkbox from './Checkbox.svelte';
	import FormDialog from './FormDialog.svelte';
	import { Input } from './kit/input';
	import LimitField from './LimitField.svelte';

	let { dialog }: { dialog: Extract<OpenDialog, { kind: 'group' }> } = $props();
	const { daemon } = getApp();

	// Read once: where the user starts from.
	// svelte-ignore state_referenced_locally
	const { group } = dialog;
	let name = $state(group?.name ?? '');
	let downloadLimit = $state(group?.downloadLimit ?? null);
	let uploadLimit = $state(group?.uploadLimit ?? null);
	let obeysGlobalLimits = $state(group?.obeysGlobalLimits ?? true);

	const SPEED = {
		unit: 'KB/s',
		modes: { none: 'No limit' },
		own: { name: 'Limit to', initial: 1000 },
		min: 1
	};
</script>

<FormDialog
	title={group ? 'Bandwidth group' : 'New bandwidth group'}
	subject={group?.name ?? 'Its torrents share these limits'}
	submitLabel="Save"
	canSubmit={name.trim() !== ''}
	onsubmit={() =>
		daemon.setGroup({ name: name.trim(), downloadLimit, uploadLimit, obeysGlobalLimits })}
>
	{#if !group}
		<label class="grid gap-1.5">
			<span class="text-muted-foreground">Name, which can’t be changed later</span>
			<Input bind:value={name} />
		</label>
	{/if}
	<div class="divide-y rounded-lg bg-muted px-3">
		<LimitField
			label="Download"
			{...SPEED}
			value={downloadLimit ?? 'none'}
			onchange={(choice) => (downloadLimit = choice === 'none' ? null : choice)}
		/>
		<LimitField
			label="Upload"
			{...SPEED}
			value={uploadLimit ?? 'none'}
			onchange={(choice) => (uploadLimit = choice === 'none' ? null : choice)}
		/>
		<div class="flex min-h-11 items-center justify-between gap-3">
			<span aria-hidden="true">Also obey the daemon’s speed limits</span>
			<Checkbox
				label="Also obey the daemon’s speed limits"
				checked={obeysGlobalLimits}
				onchange={(checked) => (obeysGlobalLimits = checked)}
			/>
		</div>
	</div>
</FormDialog>
