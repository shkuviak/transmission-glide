<script lang="ts">
	import type { Snippet } from 'svelte';
	import ConnectionBanner from './ConnectionBanner.svelte';
	import DialogHost from './DialogHost.svelte';
	import DropTarget from './DropTarget.svelte';
	import NoticeList from './NoticeList.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<!-- What every screen has in common. -->
<div class="flex h-dvh flex-col">
	<ConnectionBanner />
	{@render children()}
	<NoticeList />
	<DropTarget />
</div>
<DialogHost />
