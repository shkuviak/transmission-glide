<script lang="ts">
	import {
		formatPercent,
		formatRatio,
		formatSize,
		formatSpeed,
		formatTimeLeft
	} from '../domain/format';
	import { isStalled, type Torrent, type TorrentState } from '../domain/torrent';
	import { getApp } from './app';
	import ProgressRing from './ProgressRing.svelte';

	let { torrent }: { torrent: Torrent } = $props();
	const { commands, connection, selection } = getApp();

	const STATE_NAMES: Record<TorrentState, string> = {
		stopped: 'Stopped',
		queued: 'Queued',
		verifying: 'Verifying',
		downloading: 'Downloading',
		seeding: 'Seeding'
	};

	const isCurrent = $derived(selection.current === torrent.id);
	const summary = $derived.by(() => {
		const state = STATE_NAMES[torrent.state] + (isStalled(torrent) ? ', stalled' : '');
		if (!torrent.hasMetadata) return `${state} · waiting for file list`;
		const parts = [state];
		if (torrent.progress < 1) {
			parts.push(`${formatSize(torrent.downloadedSize)} of ${formatSize(torrent.wantedSize)}`);
			if (torrent.state === 'downloading' && torrent.secondsLeft !== null) {
				parts.push(formatTimeLeft(torrent.secondsLeft));
			}
		} else {
			parts.push(formatSize(torrent.wantedSize), `ratio ${formatRatio(torrent.ratio)}`);
		}
		return parts.join(' · ');
	});

	function select() {
		selection.current = torrent.id;
	}

	function toggle() {
		select();
		void commands.run('torrent.toggle');
	}
</script>

<li
	data-torrent-row
	class={[
		'relative flex items-center gap-3 px-3.5 after:absolute after:right-0 after:bottom-0 after:left-15 after:h-px after:bg-border last:after:hidden',
		isCurrent ? 'bg-accent' : 'hover:bg-muted/50'
	]}
>
	<ProgressRing {torrent} disabled={!connection.isOnline} onclick={toggle} />
	<button
		type="button"
		class="flex min-w-0 flex-1 items-center gap-4 rounded-lg py-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
		aria-current={isCurrent}
		onclick={select}
	>
		<span class="min-w-0 flex-1">
			<span class="block truncate font-medium" title={torrent.name}>{torrent.name}</span>
			{#if torrent.error !== null}
				<span class="block truncate text-sm text-destructive">{torrent.error}</span>
			{:else}
				<span class="block truncate text-sm text-muted-foreground">{summary}</span>
			{/if}
		</span>
		<span class="shrink-0 text-right text-sm text-muted-foreground tabular-nums">
			{#if torrent.downloadSpeed > 0}
				<span class="block text-primary">
					<span class="sr-only">Downloading at</span>
					<span aria-hidden="true">↓</span>
					{formatSpeed(torrent.downloadSpeed)}
				</span>
			{:else if torrent.progress < 1}
				<span class="block">{formatPercent(torrent.progress)}</span>
			{/if}
			{#if torrent.uploadSpeed > 0}
				<span class="block text-success">
					<span class="sr-only">Uploading at</span>
					<span aria-hidden="true">↑</span>
					{formatSpeed(torrent.uploadSpeed)}
				</span>
			{/if}
		</span>
	</button>
</li>
