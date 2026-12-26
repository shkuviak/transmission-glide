<script lang="ts">
	import { getApp } from './app';

	const { notices } = getApp();
</script>

<div
	class="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2"
	aria-live="polite"
>
	{#each notices.list as notice (notice.id)}
		<button
			type="button"
			class={[
				'pointer-events-auto max-w-full rounded-xl px-4 py-2.5 text-left text-sm font-medium shadow-lg outline-none focus-visible:ring-3 focus-visible:ring-ring',
				notice.kind === 'error'
					? 'bg-destructive text-destructive-foreground'
					: 'bg-foreground text-background'
			]}
			title="Dismiss"
			onclick={() => notices.dismiss(notice.id)}
		>
			{notice.message}
		</button>
	{/each}
</div>
