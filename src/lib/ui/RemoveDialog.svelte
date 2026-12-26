<script lang="ts">
	import { formatSize } from '../domain/format';
	import type { Dialog as OpenDialog } from '../state/dialogs.svelte';
	import { getApp } from './app';
	import { Button } from './kit/button';
	import * as Dialog from './kit/dialog';
	import { plural } from './names';

	let { dialog }: { dialog: Extract<OpenDialog, { kind: 'remove' }> } = $props();
	const { connection, dialogs, notices, torrents } = getApp();

	const count = $derived(dialog.torrents.length);
	const subject = $derived(count === 1 ? 'this torrent' : plural(count));
	const size = $derived(
		formatSize(dialog.torrents.reduce((sum, torrent) => sum + torrent.downloadedSize, 0))
	);
	const action = $derived(dialog.deleteFiles ? 'Delete with files' : 'Remove');
	let isBusy = $state(false);

	async function confirm() {
		isBusy = true;
		const ids = dialog.torrents.map((torrent) => torrent.id);
		try {
			await torrents.remove(ids, { deleteFiles: dialog.deleteFiles });
			notices.info(`${dialog.deleteFiles ? 'Deleted' : 'Removed'} ${plural(count)}`);
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			notices.error(`Nothing was confirmed as removed. ${reason}`);
		}
		dialogs.close();
	}
</script>

<Dialog.Root open onOpenChange={() => dialogs.close()}>
	<Dialog.Content showCloseButton={false}>
		<Dialog.Header>
			<Dialog.Title>
				{dialog.deleteFiles ? `Delete ${subject} and the files?` : `Remove ${subject}?`}
			</Dialog.Title>
			<Dialog.Description class="wrap-anywhere">
				{#if count === 1}“{dialog.torrents[0]?.name}”{:else}They{/if} will be removed from the daemon.
				{#if dialog.deleteFiles}
					<strong class="font-semibold text-foreground">
						{size} of downloaded files will be deleted. This can’t be undone.
					</strong>
				{:else}
					Downloaded files stay on disk.
				{/if}
			</Dialog.Description>
		</Dialog.Header>
		<div class="grid grid-cols-2 gap-2">
			<Button size="lg" variant="secondary" onclick={() => dialogs.close()}>Cancel</Button>
			<Button
				size="lg"
				class={dialog.deleteFiles
					? 'bg-destructive text-destructive-foreground hover:bg-destructive/85'
					: ''}
				disabled={isBusy || !connection.isOnline}
				onclick={confirm}
			>
				{action}
			</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
