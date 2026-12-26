<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import {
		formatPercent,
		formatRatio,
		formatSize,
		formatSpeed,
		formatTimeLeft
	} from '../domain/format';
	import { isStalled, type Torrent } from '../domain/torrent';
	import { getApp } from './app';
	import { STATE_NAMES } from './names';
	import ProgressRing from './ProgressRing.svelte';

	interface Props {
		torrent: Torrent;
		/** Position in the whole list, since only part of it is in the page. */
		position: number;
		count: number;
		top: number;
		height: number;
	}
	let { torrent, position, count, top, height }: Props = $props();
	const { connection, details, notices, preferences, selection, torrents } = getApp();

	const LONG_PRESS_MS = 450;

	const isSelected = $derived(selection.isSelected(torrent.id));
	const isSelecting = $derived(selection.selected.length > 0);
	const isCurrent = $derived(selection.current === torrent.id);
	const summary = $derived.by(() => {
		const state = STATE_NAMES[torrent.state] + (isStalled(torrent) ? ', stalled' : '');
		if (!torrent.hasMetadata) return `${state} · waiting for file list`;
		if (torrent.state === 'verifying') return `${state} · ${formatPercent(torrent.verifyProgress)}`;
		const parts = [state];
		if (torrent.progress < 1) {
			parts.push(`${formatSize(torrent.downloadedSize)} of ${formatSize(torrent.wantedSize)}`);
			if (torrent.state === 'downloading' && torrent.secondsLeft !== null) {
				parts.push(formatTimeLeft(torrent.secondsLeft));
			}
		} else {
			parts.push(formatSize(torrent.wantedSize), `ratio ${formatRatio(torrent.ratio)}`);
		}
		return parts.join(' · ');
	});

	let pressTimer: ReturnType<typeof setTimeout> | undefined;
	let wasLongPress = false;

	function handlePointerDown(event: PointerEvent) {
		wasLongPress = false;
		if (event.pointerType !== 'touch') return;
		pressTimer = setTimeout(() => {
			wasLongPress = true;
			selection.toggle(torrent.id);
		}, LONG_PRESS_MS);
	}

	function handleClick(event: MouseEvent) {
		if (wasLongPress) {
			wasLongPress = false;
			return;
		}
		const isTouch = event instanceof PointerEvent && event.pointerType === 'touch';
		if (event.shiftKey) selection.extendTo(torrent.id);
		else if (event.ctrlKey || event.metaKey) selection.toggleFromCurrent(torrent.id);
		else if (isTouch && isSelecting) selection.toggle(torrent.id);
		else {
			selection.focus(torrent.id);
			details.isOpen = true;
		}
	}

	/** Acts on this Torrent alone, whatever is selected. */
	function toggleRunning() {
		const isStopped = torrent.state === 'stopped';
		void notices.guard(isStopped ? 'Start' : 'Stop', () =>
			isStopped ? torrents.start([torrent.id]) : torrents.stop([torrent.id])
		);
	}
</script>

<li
	data-torrent-row={torrent.id}
	class={[
		'group absolute inset-x-0 flex items-center gap-3 px-3.5 select-none after:absolute after:right-0 after:bottom-0 after:left-15 after:h-px after:bg-border',
		isSelected ? 'bg-selected' : isCurrent ? 'bg-accent' : 'hover:bg-muted/50'
	]}
	style:top="{top}px"
	style:height="{height}px"
	aria-posinset={position}
	aria-setsize={count}
>
	<ProgressRing {torrent} disabled={!connection.isOnline} onclick={toggleRunning} />
	<button
		type="button"
		data-select-torrent
		class="flex h-full min-w-0 flex-1 touch-pan-y items-center gap-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
		aria-current={isCurrent}
		aria-pressed={isSelected}
		onclick={handleClick}
		onpointerdown={handlePointerDown}
		onpointerup={() => clearTimeout(pressTimer)}
		onpointercancel={() => clearTimeout(pressTimer)}
		onpointerleave={() => clearTimeout(pressTimer)}
		oncontextmenu={(event) => {
			if (wasLongPress) event.preventDefault();
		}}
	>
		<span class="min-w-0 flex-1">
			<span class="block truncate font-medium" title={torrent.name}>{torrent.name}</span>
			{#if !preferences.compact}
				<span
					class={[
						'block truncate text-sm',
						torrent.error === null ? 'text-muted-foreground' : 'text-destructive'
					]}
				>
					{torrent.error ?? summary}
				</span>
			{/if}
		</span>
		<span
			class={[
				'shrink-0 text-right text-sm text-muted-foreground tabular-nums',
				preferences.compact && 'flex gap-3'
			]}
		>
			{#if torrent.downloadSpeed > 0}
				<span class="block text-primary">
					<span class="sr-only">Downloading at</span>
					<span aria-hidden="true">↓</span>
					{formatSpeed(torrent.downloadSpeed)}
				</span>
			{:else if torrent.progress < 1}
				<span class="block">{formatPercent(torrent.progress)}</span>
			{/if}
			{#if torrent.uploadSpeed > 0}
				<span class="block text-success">
					<span class="sr-only">Uploading at</span>
					<span aria-hidden="true">↑</span>
					{formatSpeed(torrent.uploadSpeed)}
				</span>
			{/if}
		</span>
	</button>
	<button
		type="button"
		class={[
			'grid size-5.5 shrink-0 place-items-center rounded-full border-[1.5px] outline-none after:absolute after:size-9 focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring',
			isSelected ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground',
			!isSelecting && 'opacity-0 group-hover:opacity-100 pointer-coarse:hidden'
		]}
		aria-label="Select {torrent.name}"
		aria-pressed={isSelected}
		onclick={(event) =>
			event.shiftKey ? selection.extendTo(torrent.id) : selection.toggle(torrent.id)}
	>
		{#if isSelected}<Check class="size-3.5" strokeWidth={3} aria-hidden="true" />{/if}
	</button>
</li>
