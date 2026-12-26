<script lang="ts">
	import { getApp } from './app';
	import DetailPane from './DetailPane.svelte';
	import Sidebar from './Sidebar.svelte';
	import Toolbar from './Toolbar.svelte';
	import TorrentList from './TorrentList.svelte';

	const { selection, view } = getApp();

	/** On narrow screens the filters slide over the list. */
	let areFiltersOpen = $state(false);

	// Also runs when Torrents change state and so drop out of the current filter.
	$effect(() => {
		void view.visible;
		selection.prune();
	});
</script>

<div class="relative flex min-h-0 flex-1">
	{#if areFiltersOpen}
		<button
			type="button"
			class="fixed inset-0 z-30 animate-in bg-black/40 duration-200 fade-in-0 md:hidden"
			aria-label="Close filters"
			onclick={() => (areFiltersOpen = false)}
		></button>
	{/if}
	<aside
		class={[
			'w-59 shrink-0 flex-col border-r bg-sidebar md:flex',
			areFiltersOpen
				? 'fixed inset-y-0 left-0 z-40 flex w-72 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] md:p-0 animate-in shadow-2xl duration-200 slide-in-from-left md:animate-none md:static md:w-59'
				: 'hidden'
		]}
	>
		<Sidebar onchoose={() => (areFiltersOpen = false)} />
	</aside>
	<main class="flex min-w-0 flex-1 flex-col bg-card">
		<Toolbar onopenfilters={() => (areFiltersOpen = true)} />
		<TorrentList />
	</main>
	<DetailPane />
</div>
