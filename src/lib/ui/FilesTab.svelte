<script lang="ts">
	import { SvelteMap } from 'svelte/reactivity';
	import { toFileLines, type FileNode } from '../domain/files';
	import type { Torrent } from '../domain/torrent';
	import { getApp } from './app';
	import FileRow from './FileRow.svelte';
	import { offsetsOf, virtualWindow } from './virtual-window';

	interface Props {
		torrent: Torrent;
		/** What scrolls this tab. Only the files in view are in the page. */
		scroller: { readonly top: number; readonly height: number };
	}
	let { torrent, scroller }: Props = $props();
	const { details } = getApp();

	const ROW_HEIGHT = 48;
	/** Folders with more files than this start closed, so that a large torrent stays readable. */
	const MAX_OPEN = 50;

	const id = $derived(torrent.id);
	$effect(() => details.files.watch(id));

	/** Folders the user opened or closed, by path. */
	const choices = new SvelteMap<string, boolean>();
	const isOpen = (node: FileNode, depth: number) =>
		choices.get(node.path) ?? (depth === 0 || node.files.length <= MAX_OPEN);

	const lines = $derived(details.files.tree && toFileLines(details.files.tree, isOpen));
	const offsets = $derived(offsetsOf((lines ?? []).map(() => ROW_HEIGHT)));
	const range = $derived(virtualWindow(offsets, scroller.top, scroller.height));
</script>

{#if !torrent.hasMetadata}
	<p class="py-6 text-center text-muted-foreground">Waiting for the file list.</p>
{:else if lines}
	<div class="rounded-xl bg-card px-2 py-1">
		<ul class="relative" style:height="{offsets.at(-1)}px" aria-label="Files">
			{#each lines.slice(range.start, range.end) as { node, depth }, i (node.path)}
				<li
					class="absolute inset-x-0"
					style:top="{offsets[range.start + i]}px"
					aria-posinset={range.start + i + 1}
					aria-setsize={lines.length}
				>
					<FileRow
						{node}
						{torrent}
						{depth}
						isOpen={isOpen(node, depth)}
						ontoggle={() => choices.set(node.path, !isOpen(node, depth))}
					/>
				</li>
			{/each}
		</ul>
	</div>
{:else if details.files.problem !== null}
	<p class="text-destructive">{details.files.problem}</p>
{/if}
