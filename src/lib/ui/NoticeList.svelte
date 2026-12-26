<script lang="ts">
	import { getApp } from './app';

	const { notices } = getApp();
</script>

<div
	class="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2"
	aria-live="polite"
>
	{#each notices.list as notice (notice.id)}
		<div
			class={[
				'pointer-events-auto flex animate-in duration-200 fade-in-0 slide-in-from-bottom-4 max-w-full items-center rounded-xl text-sm font-medium shadow-lg',
				notice.kind === 'error'
					? 'bg-destructive text-destructive-foreground'
					: 'bg-foreground text-background'
			]}
		>
			<button
				type="button"
				class="min-w-0 rounded-xl px-4 py-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
				title="Dismiss"
				onclick={() => notices.dismiss(notice.id)}
			>
				{notice.message}
			</button>
			{#if notice.action}
				{const action = $derived(notice.action)}
				<button
					type="button"
					class="rounded-xl py-2.5 pr-4 pl-2 font-semibold underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
					onclick={() => {
						notices.dismiss(notice.id);
						action.run();
					}}
				>
					{action.label}
				</button>
			{/if}
		</div>
	{/each}
</div>
