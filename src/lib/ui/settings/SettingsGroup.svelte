<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title?: string;
		/** Explains the group, below it. */
		note?: string;
		children: Snippet;
	}
	let { title, note, children }: Props = $props();
</script>

<section>
	{#if title}<h3 class="mb-1.5 px-3.5 text-sm text-muted-foreground">{title}</h3>{/if}
	<div class="divide-y rounded-xl bg-card px-3.5">{@render children()}</div>
	{#if note}<p class="mt-1.5 px-3.5 text-sm text-muted-foreground">{note}</p>{/if}
</section>
