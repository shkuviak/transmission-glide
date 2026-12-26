<script lang="ts">
	import { isTorrentLink, splitLinks } from '../domain/torrent-source';
	import { getApp } from './app';
	import { isTextField } from './keyboard';

	const { connection, dialogs, notices } = getApp();
	/** Enter and leave events also fire for every element inside the page. */
	let depth = $state(0);

	/** Opens the Add sheet with what was dropped or pasted. Returns whether there was anything. */
	function offer(data: DataTransfer | null): boolean {
		const files = [...(data?.files ?? [])].filter((file) => /\.torrent$/i.test(file.name));
		const text = data?.getData('text/uri-list') || data?.getData('text/plain') || '';
		const links = splitLinks(text).filter(isTorrentLink).join('\n');
		if (files.length === 0 && !links) return false;
		if (connection.isOnline) dialogs.open({ kind: 'add', files, links });
		else notices.error('Not connected to the daemon.');
		return true;
	}

	function handleDrop(event: DragEvent) {
		depth = 0;
		if (isTextField(event.target) && !event.dataTransfer?.files.length) return;
		event.preventDefault();
		if (!offer(event.dataTransfer)) notices.error('Only .torrent files and links can be added.');
	}

	function handlePaste(event: ClipboardEvent) {
		if (!isTextField(event.target) && offer(event.clipboardData)) event.preventDefault();
	}
</script>

<svelte:window
	ondragenter={() => depth++}
	ondragleave={() => (depth = Math.max(0, depth - 1))}
	ondragover={(event) => event.preventDefault()}
	ondrop={handleDrop}
	onpaste={handlePaste}
/>

{#if depth > 0}
	<div
		class="pointer-events-none fixed inset-3 z-60 grid place-items-center rounded-2xl border-3 border-dashed border-primary bg-background/80 text-xl font-semibold"
	>
		Drop to add torrents
	</div>
{/if}
