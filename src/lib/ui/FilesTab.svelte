<script lang="ts">
	import type { Torrent } from '../domain/torrent';
	import { getApp } from './app';
	import FileRow from './FileRow.svelte';

	let { torrent }: { torrent: Torrent } = $props();
	const { details } = getApp();

	const id = $derived(torrent.id);
	$effect(() => details.files.watch(id));
</script>

{#if !torrent.hasMetadata}
	<p class="py-6 text-center text-muted-foreground">Waiting for the file list.</p>
{:else if details.files.tree}
	<ul class="rounded-xl bg-card px-2 py-1">
		{#each details.files.tree as node (node.path)}
			<FileRow {node} {torrent} depth={0} />
		{/each}
	</ul>
{:else if details.files.problem !== null}
	<p class="text-destructive">{details.files.problem}</p>
{/if}
