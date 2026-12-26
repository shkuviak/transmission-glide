<script lang="ts">
	import {
		formatDate,
		formatPercent,
		formatRatio,
		formatSize,
		formatSpeed,
		formatWhen
	} from '../domain/format';
	import type { Torrent } from '../domain/torrent';
	import { getApp } from './app';
	import FactList from './FactList.svelte';

	let { torrent }: { torrent: Torrent } = $props();
	const { details } = getApp();

	const id = $derived(torrent.id);
	$effect(() => details.facts.watch(id));

	const facts = $derived(details.facts.value);
	const isLink = $derived(/^https?:\/\/\S+$/.test(facts?.comment ?? ''));
</script>

<div class="grid gap-5">
	{#if torrent.labels.length > 0}
		<ul class="flex flex-wrap gap-1.5" aria-label="Labels">
			{#each torrent.labels as label (label)}
				<li class="rounded-full bg-accent px-2.5 py-0.5 text-sm">{label}</li>
			{/each}
		</ul>
	{/if}

	<FactList
		title="Activity"
		facts={[
			[
				'Downloaded',
				torrent.progress < 1
					? `${formatSize(torrent.downloadedSize)} of ${formatSize(torrent.wantedSize)}`
					: formatSize(torrent.wantedSize)
			],
			['Uploaded', facts && formatSize(facts.uploadedEver)],
			['Ratio', formatRatio(torrent.ratio)],
			['Download speed', torrent.downloadSpeed > 0 ? formatSpeed(torrent.downloadSpeed) : null],
			['Upload speed', torrent.uploadSpeed > 0 ? formatSpeed(torrent.uploadSpeed) : null],
			['Peers', facts && String(facts.connectedPeers)],
			[
				'Available from peers',
				facts && torrent.state === 'downloading' ? formatPercent(facts.availability) : null
			],
			['Last active', facts?.lastActiveAt ? formatWhen(facts.lastActiveAt) : null],
			['Damaged data', facts?.corruptEver ? formatSize(facts.corruptEver) : null]
		]}
	/>

	{#if facts}
		<FactList
			title="Torrent"
			facts={[
				['Folder', torrent.folder, 'torrent.copyFolder'],
				['Queue position', String(torrent.queuePosition + 1)],
				['Size', facts.totalSize === torrent.wantedSize ? null : formatSize(facts.totalSize)],
				['Added', formatDate(torrent.addedAt)],
				['Completed', facts.completedAt && formatDate(facts.completedAt)],
				['Created', facts.createdAt && formatDate(facts.createdAt)],
				['Created with', facts.creator],
				['Privacy', facts.isPrivate ? 'Private, trackers only' : 'Public'],
				[
					'Pieces',
					facts.pieceCount > 0 ? `${facts.pieceCount} × ${formatSize(facts.pieceSize)}` : null
				],
				['Comment', isLink ? null : facts.comment]
			]}
		/>
		{#if isLink}
			<a
				class="rounded-md px-1 text-primary underline-offset-4 outline-none wrap-anywhere hover:underline focus-visible:ring-3 focus-visible:ring-ring"
				href={facts.comment}
				target="_blank"
				rel="external noopener noreferrer"
			>
				{facts.comment}
			</a>
		{/if}
		<p class="px-1 font-mono text-xs text-muted-foreground break-all select-all" title="Info hash">
			{torrent.id}
		</p>
	{:else if details.facts.problem !== null}
		<p class="text-destructive">{details.facts.problem}</p>
	{/if}
</div>
