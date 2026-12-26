<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { getApp } from './app';
	import CloseDetailsButton from './CloseDetailsButton.svelte';
	import * as Dialog from './kit/dialog';
	import ResizeHandle from './ResizeHandle.svelte';
	import SelectionSummary from './SelectionSummary.svelte';
	import TorrentPanel from './TorrentPanel.svelte';

	const { details, preferences, selection } = getApp();

	/** Beside the list when there is room, over it when there is not, and a sheet on phones. */
	const isWide = new MediaQuery('width >= 70rem');
	const isPhone = new MediaQuery('width < 48rem');

	const { torrent, isSummary } = $derived.by(() => {
		const { targets, selected } = selection;
		// While picking Torrents on a small screen, the pane would hide the list.
		const isHidden = !isWide.current && selected.length > 0;
		return {
			torrent: targets.length === 1 && !isHidden ? targets[0] : undefined,
			isSummary: targets.length > 1 && !isHidden
		};
	});
	const USUAL_WIDTH = 384;
	const MIN_WIDTH = 320;
	/** What has to stay for the sidebar and the list, or for the edge of the list under the pane. */
	const ROOM_FOR_LIST = 660;
	const ROOM_FOR_EDGE = 64;
	let windowWidth = $state(window.innerWidth);
	const maxWidth = $derived(windowWidth - (isWide.current ? ROOM_FOR_LIST : ROOM_FOR_EDGE));
	/** The width while the user drags; only the final one is worth remembering. */
	let draggedWidth = $state<number | null>(null);
	const width = $derived(
		Math.min(maxWidth, Math.max(MIN_WIDTH, draggedWidth ?? preferences.detailsWidth ?? USUAL_WIDTH))
	);

	function resize(width: number, isFinal: boolean) {
		draggedWidth = isFinal ? null : width;
		if (isFinal) preferences.detailsWidth = width;
	}

	const close = () => (details.isOpen = false);

	/** How far the sheet has to be pulled down to close it. */
	const CLOSE_DISTANCE = 110;
	let dragStart = $state<number | null>(null);
	let dragDistance = $state(0);

	function startDrag(event: PointerEvent & { currentTarget: HTMLElement }) {
		event.currentTarget.setPointerCapture(event.pointerId);
		dragStart = event.clientY;
	}
	function drag(event: PointerEvent) {
		if (dragStart !== null) dragDistance = Math.max(0, event.clientY - dragStart);
	}
	function endDrag() {
		if (dragDistance > CLOSE_DISTANCE) close();
		dragStart = null;
		dragDistance = 0;
	}
</script>

<svelte:window bind:innerWidth={windowWidth} />

{#if !details.isOpen}
	<!-- Nothing -->
{:else if isPhone.current}
	{#if torrent}
		<Dialog.Root open onOpenChange={close}>
			<Dialog.Content
				class="inset-x-0 top-auto bottom-0 left-0 flex h-[88dvh] max-w-none translate-none flex-col gap-0 rounded-t-2xl rounded-b-none p-0 duration-250 data-open:slide-in-from-bottom data-open:zoom-in-100 sm:max-w-none"
				style="transform: translateY({dragDistance}px); transition-property: {dragStart === null
					? 'transform'
					: 'none'}"
				showCloseButton={false}
				onOpenAutoFocus={(event) => event.preventDefault()}
			>
				<!-- A shortcut for touch: the close button does the same. -->
				<div
					class="-mb-3 grid h-7 shrink-0 cursor-grab touch-none place-items-center"
					role="presentation"
					onpointerdown={startDrag}
					onpointermove={drag}
					onpointerup={endDrag}
					onpointercancel={() => {
						dragStart = null;
						dragDistance = 0;
					}}
				>
					<div class="h-1 w-9 rounded-full bg-muted-foreground/50"></div>
				</div>
				<Dialog.Title class="sr-only">Details</Dialog.Title>
				<Dialog.Description class="sr-only">{torrent.name}</Dialog.Description>
				<TorrentPanel {torrent} />
			</Dialog.Content>
		</Dialog.Root>
	{/if}
{:else if isWide.current || torrent}
	<aside
		class={[
			'flex shrink-0 flex-col border-l bg-background',
			isWide.current
				? 'relative'
				: 'absolute inset-y-0 right-0 z-20 animate-in shadow-2xl duration-200 slide-in-from-right'
		]}
		style:width="{width}px"
		aria-label="Details"
	>
		<ResizeHandle
			label="Width of the details"
			{width}
			min={MIN_WIDTH}
			max={maxWidth}
			onresize={resize}
			onreset={() => (preferences.detailsWidth = null)}
		/>
		{#if torrent}
			<TorrentPanel {torrent} />
		{:else if isSummary}
			<SelectionSummary />
		{:else}
			<CloseDetailsButton class="absolute top-3 right-2.5" />
			<p class="m-auto px-6 text-center text-muted-foreground">Select a torrent to see more.</p>
		{/if}
	</aside>
{/if}
