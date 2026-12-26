<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { getApp } from './app';
	import * as Dialog from './kit/dialog';
	import SelectionSummary from './SelectionSummary.svelte';
	import TorrentPanel from './TorrentPanel.svelte';

	const { details, selection } = getApp();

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
	const close = () => (details.isOpen = false);
</script>

{#if !details.isOpen}
	<!-- Nothing -->
{:else if isPhone.current}
	{#if torrent}
		<Dialog.Root open onOpenChange={close}>
			<Dialog.Content
				class="inset-x-0 top-auto bottom-0 left-0 flex h-[88dvh] max-w-none translate-none flex-col gap-0 rounded-b-none p-0 sm:max-w-none"
				showCloseButton={false}
				onOpenAutoFocus={(event) => event.preventDefault()}
			>
				<Dialog.Title class="sr-only">Details</Dialog.Title>
				<Dialog.Description class="sr-only">{torrent.name}</Dialog.Description>
				<TorrentPanel {torrent} onclose={close} />
			</Dialog.Content>
		</Dialog.Root>
	{/if}
{:else if isWide.current || torrent}
	<aside
		class={[
			'flex w-96 shrink-0 flex-col border-l bg-background',
			!isWide.current && 'absolute inset-y-0 right-0 z-20 shadow-2xl'
		]}
		aria-label="Details"
	>
		{#if torrent}
			<TorrentPanel {torrent} onclose={isWide.current ? undefined : close} />
		{:else if isSummary}
			<SelectionSummary />
		{:else}
			<p class="m-auto px-6 text-center text-muted-foreground">Select a torrent to see more.</p>
		{/if}
	</aside>
{/if}
