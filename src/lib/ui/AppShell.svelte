<script lang="ts">
	import type { Snippet } from 'svelte';
	import ConnectionBanner from './ConnectionBanner.svelte';
	import DialogHost from './DialogHost.svelte';
	import DropTarget from './DropTarget.svelte';
	import NoticeList from './NoticeList.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<!-- What every screen has in common. -->
<!-- The insets keep clear of a phone's notch. -->
<div
	class="flex h-dvh flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
>
	<ConnectionBanner />
	{@render children()}
	<NoticeList />
	<DropTarget />
</div>
<DialogHost />
