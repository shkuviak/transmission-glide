<script lang="ts">
	import Command from '@lucide/svelte/icons/command';
	import ListFilter from '@lucide/svelte/icons/list-filter';
	import PanelRight from '@lucide/svelte/icons/panel-right';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Plus from '@lucide/svelte/icons/plus';
	import Rows from '@lucide/svelte/icons/rows-4';
	import Trash from '@lucide/svelte/icons/trash-2';
	import X from '@lucide/svelte/icons/x';
	import { MediaQuery } from 'svelte/reactivity';
	import { getApp } from './app';
	import CommandButton from './CommandButton.svelte';
	import { Button } from './kit/button';
	import { STATE_FILTER_NAMES } from './names';
	import SearchField from './SearchField.svelte';
	import SortSelect from './SortSelect.svelte';

	let { onopenfilters }: { onopenfilters: () => void } = $props();
	const { selection, view } = getApp();

	const isNarrow = new MediaQuery('width < 48rem');

	const title = $derived.by(() => {
		const { state, label, tracker, folder } = view.filter;
		const narrowed = [label, tracker, folder].filter((value) => value !== null);
		if (state !== 'all' || narrowed.length === 0) narrowed.unshift(STATE_FILTER_NAMES[state]);
		return narrowed.join(', ');
	});
</script>

<header class="border-b bg-background px-3 py-2 md:px-4">
	<div class="flex min-h-9 items-center gap-1">
		{#if selection.selected.length > 0}
			<h1 class="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight" aria-live="polite">
				{selection.selected.length} selected
			</h1>
			<CommandButton command="torrent.start" icon={Play} />
			<CommandButton command="torrent.stop" icon={Pause} />
			<CommandButton command="torrent.remove" icon={X} />
			<CommandButton
				command="torrent.delete"
				icon={Trash}
				class="text-destructive hover:text-destructive"
			/>
			<CommandButton command="details.toggle" icon={PanelRight} class="max-[70rem]:hidden" />
			<Button size="lg" variant="secondary" onclick={() => selection.clear()}>Done</Button>
		{:else}
			<Button
				variant="ghost"
				size="icon-lg"
				class="text-primary hover:text-primary md:hidden"
				aria-label="Filters"
				onclick={onopenfilters}
			>
				<ListFilter class="size-5" />
			</Button>
			<h1 class="min-w-28 flex-1 truncate text-lg font-semibold tracking-tight" {title}>{title}</h1>
			{#if !isNarrow.current}<SortSelect />{/if}
			<CommandButton command="view.toggleCompact" icon={Rows} class="max-md:hidden" />
			<CommandButton command="details.toggle" icon={PanelRight} class="max-[70rem]:hidden" />
			<CommandButton command="palette.open" icon={Command} />
			<CommandButton command="torrents.add" icon={Plus} />
			{#if !isNarrow.current}<div class="ml-1 w-56 min-w-24"><SearchField /></div>{/if}
		{/if}
	</div>
	{#if isNarrow.current && selection.selected.length === 0}
		<div class="pt-2"><SearchField /></div>
	{/if}
</header>
