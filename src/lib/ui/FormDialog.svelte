<script lang="ts">
	import type { Snippet } from 'svelte';
	import { getApp } from './app';
	import { Button } from './kit/button';
	import * as Dialog from './kit/dialog';

	interface Props {
		title: string;
		/** What the form is about, such as the name of a Torrent. */
		subject: string;
		submitLabel: string;
		canSubmit?: boolean;
		/** The dialog closes when this succeeds, and shows the reason when it fails. */
		onsubmit: () => void | Promise<void>;
		children: Snippet;
	}
	let { title, subject, submitLabel, canSubmit = true, onsubmit, children }: Props = $props();
	const { connection, dialogs } = getApp();

	let isBusy = $state(false);
	let problem = $state<string | null>(null);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		isBusy = true;
		problem = null;
		try {
			await onsubmit();
			dialogs.close();
		} catch (error) {
			problem = error instanceof Error ? error.message : String(error);
		}
		isBusy = false;
	}
</script>

<Dialog.Root open onOpenChange={() => dialogs.close()}>
	<Dialog.Content class="max-h-[88dvh] overflow-y-auto sm:max-w-md" showCloseButton={false}>
		<Dialog.Header>
			<Dialog.Title>{title}</Dialog.Title>
			<Dialog.Description class="truncate" title={subject}>{subject}</Dialog.Description>
		</Dialog.Header>
		<form class="grid min-w-0 gap-4" onsubmit={submit}>
			{@render children()}
			{#if problem !== null}
				<p class="text-destructive wrap-anywhere" role="alert">{problem}</p>
			{/if}
			<div class="grid grid-cols-2 gap-2">
				<Button size="lg" variant="secondary" onclick={() => dialogs.close()}>Cancel</Button>
				<Button type="submit" size="lg" disabled={!canSubmit || isBusy || !connection.isOnline}>
					{submitLabel}
				</Button>
			</div>
		</form>
	</Dialog.Content>
</Dialog.Root>
