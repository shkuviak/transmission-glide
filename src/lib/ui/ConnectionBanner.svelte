<script lang="ts">
	import type { DaemonErrorKind } from '../rpc/errors';
	import { getApp } from './app';
	import { Button } from './kit/button';

	const { commands, connection } = getApp();

	const ADVICE: Partial<Record<DaemonErrorKind, string>> = {
		unauthorized: 'Reconnect to enter them.',
		forbidden: 'Check the allow-lists in the daemon’s settings.'
	};
	const advice = $derived((connection.error && ADVICE[connection.error.kind]) ?? 'Reconnecting…');
</script>

<div role="status">
	{#if connection.status === 'lost'}
		<div
			class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-warning px-4 py-2 text-sm font-medium text-warning-foreground"
		>
			<span>{connection.error?.message} {advice}</span>
			<Button
				size="sm"
				variant="outline"
				class="border-current bg-transparent text-current hover:bg-transparent hover:text-current hover:underline dark:border-current dark:bg-transparent dark:hover:bg-transparent"
				onclick={() => commands.run('connection.retry')}
			>
				{commands.get('connection.retry').title}
			</Button>
		</div>
	{/if}
</div>
