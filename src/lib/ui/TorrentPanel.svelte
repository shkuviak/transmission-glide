<script lang="ts">
	import Gauge from '@lucide/svelte/icons/gauge';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Tag from '@lucide/svelte/icons/tag';
	import X from '@lucide/svelte/icons/x';
	import { formatPercent, formatTimeLeft } from '../domain/format';
	import { isStalled, type Torrent } from '../domain/torrent';
	import { DETAIL_TABS } from '../state/torrent-details.svelte';
	import { getApp } from './app';
	import CommandButton from './CommandButton.svelte';
	import CommandMenu from './CommandMenu.svelte';
	import FilesTab from './FilesTab.svelte';
	import { Button } from './kit/button';
	import * as Tabs from './kit/tabs';
	import { STATE_NAMES, TAB_NAMES } from './names';
	import OverviewTab from './OverviewTab.svelte';
	import PeersTab from './PeersTab.svelte';
	import TrackersTab from './TrackersTab.svelte';

	interface Props {
		torrent: Torrent;
		/** Shows a close button when given. */
		onclose?: () => void;
	}
	let { torrent, onclose }: Props = $props();
	const { connection, details } = getApp();

	let panel = $state<HTMLElement | null>(null);
	const scroller = $state({ top: 0, height: 0 });
	$effect(() => {
		if (!panel) return;
		const observer = new ResizeObserver(([entry]) => {
			scroller.height = entry?.contentRect.height ?? 0;
		});
		observer.observe(panel);
		return () => observer.disconnect();
	});
	// Another tab or Torrent starts at the top.
	const content = $derived(`${torrent.id} ${details.tab}`);
	$effect(() => {
		void content;
		if (panel) panel.scrollTop = scroller.top = 0;
	});

	const isVerifying = $derived(torrent.state === 'verifying');
	const fraction = $derived(isVerifying ? torrent.verifyProgress : torrent.progress);
	const status = $derived(
		[
			STATE_NAMES[torrent.state] + (isStalled(torrent) ? ', stalled' : ''),
			formatPercent(fraction),
			...(torrent.state === 'downloading' && torrent.secondsLeft !== null
				? [formatTimeLeft(torrent.secondsLeft)]
				: [])
		].join(' · ')
	);
</script>

<header class="grid gap-3 p-4 pb-3">
	<div class="flex items-start gap-2">
		<h2
			class="line-clamp-3 min-w-0 flex-1 text-lg leading-snug font-semibold tracking-tight wrap-anywhere select-text"
			title={torrent.name}
		>
			{torrent.name}
		</h2>
		{#if onclose}
			<Button
				variant="ghost"
				size="icon-lg"
				class="-mt-1 -mr-1.5"
				aria-label="Close details"
				onclick={onclose}
			>
				<X class="size-5" />
			</Button>
		{/if}
	</div>
	<div class="grid gap-1.5">
		<div
			class="h-1.5 overflow-hidden rounded-full bg-track"
			role="progressbar"
			aria-label={isVerifying ? 'Verified' : 'Downloaded'}
			aria-valuenow={Math.floor(fraction * 100)}
			aria-valuemin={0}
			aria-valuemax={100}
		>
			<div
				class={[
					'h-full rounded-full transition-[width] duration-1000 ease-linear motion-reduce:transition-none',
					isVerifying ? 'bg-warning' : torrent.progress < 1 ? 'bg-primary' : 'bg-success'
				]}
				style:width="{fraction * 100}%"
			></div>
		</div>
		<p class="text-sm text-muted-foreground tabular-nums">{status}</p>
		{#if torrent.error !== null}
			<p class="text-sm text-destructive wrap-anywhere select-text">{torrent.error}</p>
		{/if}
	</div>
	<div class="flex gap-2">
		<CommandButton
			command={torrent.state === 'stopped' ? 'torrent.start' : 'torrent.stop'}
			icon={torrent.state === 'stopped' ? Play : Pause}
			label={torrent.state === 'stopped' ? 'Start' : 'Stop'}
			variant="secondary"
			class="flex-1"
		/>
		<CommandButton
			command="torrent.editLabels"
			icon={Tag}
			label="Labels"
			variant="secondary"
			class="flex-1"
		/>
		<CommandButton
			command="torrent.options"
			icon={Gauge}
			label="Limits"
			variant="secondary"
			class="flex-1"
		/>
		<CommandMenu
			label="More actions"
			groups={[
				['torrent.rename', 'torrent.move', 'torrent.editTrackers'],
				['torrent.reannounce', 'torrent.verify', 'torrent.copyMagnet'],
				['torrent.queueTop', 'torrent.queueUp', 'torrent.queueDown', 'torrent.queueBottom'],
				['torrent.remove', 'torrent.delete']
			]}
		/>
	</div>
</header>

<Tabs.Root bind:value={details.tab} class="min-h-0 flex-1 gap-0">
	<div class="border-b px-4 pb-3">
		<Tabs.List class="w-full" aria-label="Details">
			{#each DETAIL_TABS as tab (tab)}
				<Tabs.Trigger value={tab}>{TAB_NAMES[tab]}</Tabs.Trigger>
			{/each}
		</Tabs.List>
	</div>
	<!-- Only the open tab exists, and each asks the Daemon for its data while it does. -->
	<Tabs.Content
		bind:ref={panel}
		value={details.tab}
		onscroll={() => (scroller.top = panel?.scrollTop ?? 0)}
		class={[
			'min-h-0 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))] focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset',
			connection.status === 'lost' && 'opacity-60'
		]}
	>
		{#if details.tab === 'overview'}
			<OverviewTab {torrent} />
		{:else if details.tab === 'files'}
			<FilesTab {torrent} {scroller} />
		{:else if details.tab === 'peers'}
			<PeersTab {torrent} />
		{:else}
			<TrackersTab {torrent} />
		{/if}
	</Tabs.Content>
</Tabs.Root>
