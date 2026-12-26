<script lang="ts">
	import AddDialog from './AddDialog.svelte';
	import { getApp } from './app';
	import ConnectionBanner from './ConnectionBanner.svelte';
	import DropTarget from './DropTarget.svelte';
	import HelpDialog from './HelpDialog.svelte';
	import NoticeList from './NoticeList.svelte';
	import PaletteDialog from './PaletteDialog.svelte';
	import RemoveDialog from './RemoveDialog.svelte';
	import Sidebar from './Sidebar.svelte';
	import Toolbar from './Toolbar.svelte';
	import TorrentList from './TorrentList.svelte';

	const { dialogs, selection, view } = getApp();
	const dialog = $derived(dialogs.current);

	/** On narrow screens the filters slide over the list. */
	let areFiltersOpen = $state(false);

	// Also runs when Torrents change state and so drop out of the current filter.
	$effect(() => {
		void view.visible;
		selection.prune();
	});
</script>

<div class="flex h-dvh flex-col">
	<ConnectionBanner />
	<div class="flex min-h-0 flex-1">
		{#if areFiltersOpen}
			<button
				type="button"
				class="fixed inset-0 z-30 bg-black/40 md:hidden"
				aria-label="Close filters"
				onclick={() => (areFiltersOpen = false)}
			></button>
		{/if}
		<aside
			class={[
				'w-59 shrink-0 flex-col border-r bg-sidebar md:flex',
				areFiltersOpen
					? 'fixed inset-y-0 left-0 z-40 flex w-72 shadow-2xl md:static md:w-59'
					: 'hidden'
			]}
		>
			<Sidebar onchoose={() => (areFiltersOpen = false)} />
		</aside>
		<main class="flex min-w-0 flex-1 flex-col bg-card">
			<Toolbar onopenfilters={() => (areFiltersOpen = true)} />
			<TorrentList />
		</main>
	</div>
	<NoticeList />
	<DropTarget />
</div>

{#if dialog?.kind === 'add'}
	<AddDialog {dialog} />
{:else if dialog?.kind === 'remove'}
	<RemoveDialog {dialog} />
{:else if dialog?.kind === 'palette'}
	<PaletteDialog />
{:else if dialog?.kind === 'help'}
	<HelpDialog />
{/if}
