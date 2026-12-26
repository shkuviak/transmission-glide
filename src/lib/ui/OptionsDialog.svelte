<script lang="ts">
	import type { Dialog as OpenDialog } from '../state/dialogs.svelte';
	import { OptionsForm } from '../state/options-form.svelte';
	import { getApp } from './app';
	import Checkbox from './Checkbox.svelte';
	import FormDialog from './FormDialog.svelte';
	import LimitField from './LimitField.svelte';
	import { subjectOf } from './names';
	import PrioritySelect from './PrioritySelect.svelte';

	let { dialog }: { dialog: Extract<OpenDialog, { kind: 'options' }> } = $props();
	const { daemon } = getApp();

	// Read once: fixed for as long as the dialog is open.
	// svelte-ignore state_referenced_locally
	const ids = dialog.torrents.map((torrent) => torrent.id);
	let form = $state.raw<OptionsForm | null>(null);
	let problem = $state<string | null>(null);

	let groups = $state.raw<readonly string[]>([]);

	Promise.all([daemon.getOptions(ids), daemon.getGroups()]).then(
		([options, known]) => {
			form = new OptionsForm(options);
			groups = known.map((group) => group.name);
		},
		(error) => (problem = error instanceof Error ? error.message : String(error))
	);

	const SPEED = {
		unit: 'KB/s',
		modes: { none: 'No own limit' },
		own: { name: 'Limit to', initial: 1000 },
		min: 1
	};
	const SEEDING_MODES = { global: 'As in settings', never: 'Never' };
	/** The form knows "no limit" as null, which a list of choices cannot hold. */
	const asMode = (limit: number | null | undefined) => (limit === null ? 'none' : limit);
	const asLimit = (choice: 'none' | number) => (choice === 'none' ? null : choice);
</script>

<FormDialog
	title="Limits and priority"
	subject={subjectOf(dialog.torrents)}
	submitLabel="Save"
	canSubmit={form !== null && Object.keys(form.changes).length > 0}
	onsubmit={() => daemon.setOptions(ids, form?.changes ?? {})}
>
	{#if form}
		<PrioritySelect
			bind:value={() => form?.get('priority'), (value) => value && form?.set('priority', value)}
		/>
		<fieldset class="min-w-0">
			<legend class="mb-1.5 text-muted-foreground">Speed</legend>
			<div class="divide-y rounded-lg bg-muted px-3">
				{#if groups.length > 0}
					<label class="flex min-h-11 items-center justify-between gap-3">
						Bandwidth group
						<select
							class="field max-w-48"
							bind:value={() => form?.get('group'), (group) => form?.set('group', group ?? '')}
						>
							{#if form.get('group') === undefined}
								<option value={undefined} disabled>Different values</option>
							{/if}
							<option value="">None</option>
							{#each groups as group (group)}<option value={group}>{group}</option>{/each}
						</select>
					</label>
				{/if}
				<LimitField
					label="Download"
					{...SPEED}
					value={asMode(form.get('downloadLimit'))}
					onchange={(choice) => form?.set('downloadLimit', asLimit(choice))}
				/>
				<LimitField
					label="Upload"
					{...SPEED}
					value={asMode(form.get('uploadLimit'))}
					onchange={(choice) => form?.set('uploadLimit', asLimit(choice))}
				/>
				<div class="flex min-h-11 items-center justify-between gap-3">
					<span>Also obey the daemon’s speed limits</span>
					<Checkbox
						label="Also obey the daemon’s speed limits"
						checked={form.get('obeysGlobalLimits') ?? null}
						onchange={(checked) => form?.set('obeysGlobalLimits', checked)}
					/>
				</div>
			</div>
		</fieldset>
		<fieldset class="min-w-0">
			<legend class="mb-1.5 text-muted-foreground">Stop seeding</legend>
			<div class="divide-y rounded-lg bg-muted px-3">
				<LimitField
					label="By ratio"
					modes={SEEDING_MODES}
					own={{ name: 'At', initial: 2 }}
					min={0}
					step="any"
					value={form.get('ratioLimit')}
					onchange={(limit) => form?.set('ratioLimit', limit)}
				/>
				<LimitField
					label="When idle"
					unit="min"
					modes={SEEDING_MODES}
					own={{ name: 'After', initial: 30 }}
					min={1}
					value={form.get('idleLimit')}
					onchange={(limit) => form?.set('idleLimit', limit)}
				/>
			</div>
		</fieldset>
		<label class="flex items-center justify-between gap-3">
			Most peers at once
			<input
				type="number"
				class="field w-24 text-right tabular-nums"
				min="1"
				max="65535"
				required={form.get('maxPeers') !== undefined}
				placeholder="Different"
				value={form.get('maxPeers')}
				oninput={({ currentTarget: { valueAsNumber } }) => {
					if (!Number.isNaN(valueAsNumber)) form?.set('maxPeers', valueAsNumber);
				}}
			/>
		</label>
	{:else}
		<p class={problem === null ? 'text-muted-foreground' : 'text-destructive'}>
			{problem ?? 'Loading…'}
		</p>
	{/if}
</FormDialog>
