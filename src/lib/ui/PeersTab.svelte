<script lang="ts">
	import Lock from '@lucide/svelte/icons/lock';
	import { formatPercent, formatSpeed } from '../domain/format';
	import { sortPeers } from '../domain/peer';
	import type { Torrent } from '../domain/torrent';
	import { getApp } from './app';

	let { torrent }: { torrent: Torrent } = $props();
	const { details } = getApp();

	const id = $derived(torrent.id);
	$effect(() => details.peers.watch(id));

	const peers = $derived(details.peers.value && sortPeers(details.peers.value));
</script>

{#if peers && peers.length > 0}
	<ul class="divide-y rounded-xl bg-card px-3.5">
		{#each peers as peer (`${peer.address} ${peer.port}`)}
			<li class="flex min-h-13 items-center gap-3 py-1.5">
				<span class="min-w-0 flex-1">
					<span class="block truncate">{peer.client || 'Unknown client'}</span>
					<span class="flex items-center gap-1 text-sm text-muted-foreground">
						<span class="truncate">{peer.address}</span>
						{#if peer.isEncrypted}<Lock class="size-3 shrink-0" aria-label="Encrypted" />{/if}
					</span>
				</span>
				<span class="shrink-0 text-right text-sm text-muted-foreground tabular-nums">
					{#if peer.downloadSpeed > 0}
						<span class="block text-primary">
							<span class="sr-only">Downloading at</span>
							<span aria-hidden="true">↓</span>
							{formatSpeed(peer.downloadSpeed)}
						</span>
					{/if}
					{#if peer.uploadSpeed > 0}
						<span class="block text-success">
							<span class="sr-only">Uploading at</span>
							<span aria-hidden="true">↑</span>
							{formatSpeed(peer.uploadSpeed)}
						</span>
					{/if}
					{#if peer.downloadSpeed === 0 || peer.uploadSpeed === 0}
						<span class="block">has {formatPercent(peer.progress)}</span>
					{/if}
				</span>
			</li>
		{/each}
	</ul>
{:else if peers}
	<p class="py-6 text-center text-muted-foreground">
		{torrent.state === 'stopped'
			? 'A stopped torrent has no peers.'
			: 'No peers are connected right now.'}
	</p>
{:else if details.peers.problem !== null}
	<p class="text-destructive">{details.peers.problem}</p>
{/if}
