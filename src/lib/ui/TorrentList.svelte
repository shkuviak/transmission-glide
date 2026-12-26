<script lang="ts">
	import { tick, untrack } from 'svelte';
	import type { Torrent } from '../domain/torrent';
	import { getApp } from './app';
	import { Button } from './kit/button';
	import TorrentRow from './TorrentRow.svelte';
	import { offsetsOf, virtualWindow } from './virtual-window';

	const { commands, connection, preferences, selection, torrents, view } = getApp();

	const HEADING_HEIGHT = 38;
	const ROW_HEIGHT = 64;
	const COMPACT_ROW_HEIGHT = 40;

	type Item = { heading: string } | { torrent: Torrent; position: number };

	const rowHeight = $derived(preferences.compact ? COMPACT_ROW_HEIGHT : ROW_HEIGHT);
	const items = $derived.by((): Item[] => {
		const rows = view.visible.map((torrent, index) => ({ torrent, position: index + 1 }));
		const { needsAttention, others } = view.arrangement;
		if (needsAttention.length === 0) return rows;
		return [
			{ heading: 'Needs attention' },
			...rows.slice(0, needsAttention.length),
			...(others.length > 0 ? [{ heading: 'Other torrents' }] : []),
			...rows.slice(needsAttention.length)
		];
	});
	const offsets = $derived(
		offsetsOf(items.map((item) => ('heading' in item ? HEADING_HEIGHT : rowHeight)))
	);

	let scroller: HTMLElement | undefined = $state();
	let scrollTop = $state(0);
	let viewportHeight = $state(0);
	const rendered = $derived.by(() => {
		const { start, end } = virtualWindow(offsets, scrollTop, viewportHeight);
		return items.slice(start, end).map((item, i) => ({ item, top: offsets[start + i] ?? 0 }));
	});

	/** After a keyboard move: brings the row into view and gives it the focus. */
	$effect(() => {
		if (selection.revealRequests > 0) void untrack(reveal);
	});

	async function reveal() {
		const id = selection.current;
		const index = items.findIndex((item) => 'torrent' in item && item.torrent.id === id);
		if (!scroller || index < 0) return;
		const top = index === 1 && items[0] && 'heading' in items[0] ? 0 : (offsets[index] ?? 0);
		const bottom = offsets[index + 1] ?? 0;
		if (top < scroller.scrollTop) scroller.scrollTop = top;
		else if (bottom > scroller.scrollTop + viewportHeight) {
			scroller.scrollTop = bottom - viewportHeight;
		}
		scrollTop = scroller.scrollTop;
		await tick();
		scroller
			.querySelector<HTMLElement>(`[data-torrent-row="${id}"] [data-select-torrent]`)
			?.focus({ preventScroll: true });
	}
</script>

<div
	bind:this={scroller}
	bind:clientHeight={viewportHeight}
	onscroll={() => (scrollTop = scroller?.scrollTop ?? 0)}
	class="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
>
	{#if items.length > 0}
		<ul
			class={['relative transition-opacity', connection.status === 'lost' && 'opacity-60']}
			style:height="{offsets.at(-1)}px"
			aria-label="Torrents"
		>
			{#each rendered as { item, top } ('heading' in item ? item.heading : item.torrent.id)}
				{#if 'heading' in item}
					<li
						class="absolute inset-x-0 flex items-end border-b bg-background px-4 pb-1.5 text-sm font-semibold text-muted-foreground"
						style:top="{top}px"
						style:height="{HEADING_HEIGHT}px"
						role="presentation"
					>
						<h2>{item.heading}</h2>
					</li>
				{:else}
					<TorrentRow
						torrent={item.torrent}
						position={item.position}
						count={view.visible.length}
						{top}
						height={rowHeight}
					/>
				{/if}
			{/each}
		</ul>
	{:else}
		<div class="grid justify-items-center gap-4 px-6 py-16 text-center text-muted-foreground">
			{#if torrents.all.length > 0}
				<p>No torrents match.</p>
				<Button size="lg" variant="secondary" onclick={() => commands.run('list.showAll')}>
					{commands.get('list.showAll').title}
				</Button>
			{:else if connection.isOnline}
				<p>The daemon has no torrents yet.</p>
				<Button size="lg" onclick={() => commands.run('torrents.add')}>
					{commands.get('torrents.add').title}
				</Button>
			{:else if connection.status === 'connecting'}
				<p>Connecting to the daemon…</p>
			{/if}
		</div>
	{/if}
</div>
