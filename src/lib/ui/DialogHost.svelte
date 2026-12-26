<script lang="ts">
	import AddDialog from './AddDialog.svelte';
	import { getApp } from './app';
	import GroupDialog from './GroupDialog.svelte';
	import HelpDialog from './HelpDialog.svelte';
	import LabelsDialog from './LabelsDialog.svelte';
	import MoveDialog from './MoveDialog.svelte';
	import OptionsDialog from './OptionsDialog.svelte';
	import PaletteDialog from './PaletteDialog.svelte';
	import RemoveDialog from './RemoveDialog.svelte';
	import RenameDialog from './RenameDialog.svelte';
	import TrackersDialog from './TrackersDialog.svelte';

	const { dialogs } = getApp();
	const dialog = $derived(dialogs.current);
</script>

{#if dialog?.kind === 'add'}
	<AddDialog {dialog} />
{:else if dialog?.kind === 'remove'}
	<RemoveDialog {dialog} />
{:else if dialog?.kind === 'labels'}
	<LabelsDialog {dialog} />
{:else if dialog?.kind === 'rename'}
	<RenameDialog {dialog} />
{:else if dialog?.kind === 'move'}
	<MoveDialog {dialog} />
{:else if dialog?.kind === 'options'}
	<OptionsDialog {dialog} />
{:else if dialog?.kind === 'trackers'}
	<TrackersDialog {dialog} />
{:else if dialog?.kind === 'group'}
	<GroupDialog {dialog} />
{:else if dialog?.kind === 'palette'}
	<PaletteDialog />
{:else if dialog?.kind === 'help'}
	<HelpDialog />
{/if}
