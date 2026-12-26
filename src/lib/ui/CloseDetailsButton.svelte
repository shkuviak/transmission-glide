<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import { getApp } from './app';
	import { Button } from './kit/button';

	let { class: className }: { class?: string } = $props();
	const { details } = getApp();
</script>

<Button
	variant="ghost"
	size="icon-lg"
	class={className}
	aria-label="Close details"
	title="Close details"
	onclick={() => (details.isOpen = false)}
>
	<X class="size-5" />
</Button>
