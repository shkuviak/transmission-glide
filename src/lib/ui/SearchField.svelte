<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import { getApp } from './app';

	const { selection, view } = getApp();
	let input: HTMLInputElement;

	$effect(() => {
		if (!view.wantsSearch) return;
		view.wantsSearch = false;
		input.select();
	});

	function handleKeydown(event: KeyboardEvent) {
		if (event.isComposing) return;
		if (event.key === 'Escape') {
			if (view.filter.search) view.narrow({ search: '' });
			else input.blur();
		} else if (event.key === 'Enter' || event.key === 'ArrowDown') {
			// On to the results.
			input.blur();
			const first = view.visible[0];
			if (first) {
				selection.focus(first.id);
				selection.revealRequests++;
			}
		} else {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
	}
</script>

<label
	class="flex h-9 min-w-0 items-center gap-2 rounded-lg bg-muted px-2.5 text-muted-foreground focus-within:ring-3 focus-within:ring-ring"
>
	<Search class="size-4 shrink-0" aria-hidden="true" />
	<span class="sr-only">Search torrents</span>
	<input
		bind:this={input}
		bind:value={() => view.filter.search, (search) => view.narrow({ search })}
		type="text"
		class="w-full min-w-0 bg-transparent text-foreground outline-none placeholder:text-muted-foreground max-md:text-base"
		placeholder="Search"
		autocomplete="off"
		spellcheck="false"
		onkeydown={handleKeydown}
	/>
</label>
