<script lang="ts">
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import Check from '@lucide/svelte/icons/check';
	import Clock from '@lucide/svelte/icons/clock';
	import Play from '@lucide/svelte/icons/play';
	import type { Torrent, TorrentState } from '../domain/torrent';

	interface Props {
		torrent: Torrent;
		disabled: boolean;
		onclick: () => void;
	}
	let { torrent, disabled, onclick }: Props = $props();

	const RADIUS = 14.5;
	const LENGTH = 2 * Math.PI * RADIUS;
	const APPEARANCE: Record<TorrentState, { icon: typeof Play; color: string }> = {
		stopped: { icon: Play, color: 'text-muted-foreground' },
		queued: { icon: Clock, color: 'text-muted-foreground' },
		verifying: { icon: Check, color: 'text-warning' },
		downloading: { icon: ArrowDown, color: 'text-primary' },
		seeding: { icon: ArrowUp, color: 'text-success' }
	};

	const appearance = $derived(APPEARANCE[torrent.state]);
	const fraction = $derived(
		torrent.state === 'verifying' ? torrent.verifyProgress : torrent.progress
	);
	const action = $derived(torrent.state === 'stopped' ? 'Start' : 'Stop');
</script>

<button
	type="button"
	class={[
		'relative grid size-8.5 shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring disabled:pointer-events-none',
		torrent.error === null ? appearance.color : 'text-destructive'
	]}
	aria-label="{action} {torrent.name}"
	{disabled}
	{onclick}
>
	<svg
		class="absolute inset-0 -rotate-90 fill-none stroke-3"
		viewBox="0 0 34 34"
		aria-hidden="true"
	>
		<circle class="stroke-track" cx="17" cy="17" r={RADIUS} />
		<circle
			class="stroke-current transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
			cx="17"
			cy="17"
			r={RADIUS}
			stroke-dasharray={LENGTH}
			stroke-dashoffset={LENGTH * (1 - fraction)}
		/>
	</svg>
	<appearance.icon class="size-4" strokeWidth={2.25} aria-hidden="true" />
</button>
