<script lang="ts">
	import { getApp } from './app';
	import TorrentRow from './TorrentRow.svelte';

	const { connection, torrents } = getApp();
</script>

{#if torrents.all.length > 0}
	<ul
		class={['transition-opacity', connection.status === 'lost' && 'opacity-50']}
		aria-label="Torrents"
	>
		{#each torrents.all as torrent (torrent.id)}
			<TorrentRow {torrent} />
		{/each}
	</ul>
{:else if connection.isOnline}
	<p class="px-6 py-16 text-center text-muted-foreground">The daemon has no torrents yet.</p>
{:else if connection.status === 'connecting'}
	<p class="px-6 py-16 text-center text-muted-foreground">Connecting to the daemon…</p>
{/if}
