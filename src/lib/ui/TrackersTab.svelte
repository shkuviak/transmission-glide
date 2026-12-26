<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import { formatWhen } from '../domain/format';
	import type { Torrent } from '../domain/torrent';
	import type { Tracker } from '../domain/tracker';
	import { getApp } from './app';
	import CommandButton from './CommandButton.svelte';
	import { plural } from './names';

	let { torrent }: { torrent: Torrent } = $props();
	const { details } = getApp();

	const id = $derived(torrent.id);
	$effect(() => details.trackers.watch(id));

	const trackers = $derived(details.trackers.value);

	function statusOf(tracker: Tracker): string {
		if (tracker.isAnnouncing) return 'Contacting…';
		const { lastAnnounce } = tracker;
		if (lastAnnounce?.problem) return `${lastAnnounce.problem}, ${formatWhen(lastAnnounce.at)}`;
		if (lastAnnounce) return `Working, contacted ${formatWhen(lastAnnounce.at)}`;
		return tracker.isBackup ? 'Fallback, not used' : 'Not contacted yet';
	}

	function countsOf({ seeders, downloaders, nextAnnounceAt }: Tracker): string {
		return [
			...(seeders === null ? [] : [plural(seeders, 'seeder')]),
			...(downloaders === null ? [] : [`${downloaders} downloading`]),
			...(nextAnnounceAt ? [`next ${formatWhen(nextAnnounceAt)}`] : [])
		].join(' · ');
	}
</script>

<div class="grid gap-3">
	<div class="flex gap-2">
		<CommandButton
			command="torrent.editTrackers"
			icon={Pencil}
			label="Edit"
			variant="secondary"
			class="flex-1"
		/>
		<CommandButton
			command="torrent.reannounce"
			icon={RefreshCw}
			label="Ask for peers"
			variant="secondary"
			class="flex-1"
		/>
	</div>
	{#if trackers && trackers.length > 0}
		<ul class="divide-y rounded-xl bg-card px-3.5">
			{#each trackers as tracker (tracker.id)}
				{const counts = $derived(countsOf(tracker))}
				<li class="py-2.5">
					<span class="block wrap-anywhere select-text">{tracker.url}</span>
					<span
						class={[
							'block text-sm wrap-anywhere',
							tracker.lastAnnounce?.problem && !tracker.isAnnouncing
								? 'text-destructive'
								: 'text-muted-foreground'
						]}
					>
						{statusOf(tracker)}
					</span>
					{#if counts}
						<span class="block text-sm text-muted-foreground tabular-nums">{counts}</span>
					{/if}
				</li>
			{/each}
		</ul>
	{:else if trackers}
		<p class="py-6 text-center text-muted-foreground">This torrent has no trackers.</p>
	{:else if details.trackers.problem !== null}
		<p class="text-destructive">{details.trackers.problem}</p>
	{/if}
</div>
