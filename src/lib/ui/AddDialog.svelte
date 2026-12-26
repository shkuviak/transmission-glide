<script lang="ts">
	import FilePlus from '@lucide/svelte/icons/file-plus';
	import X from '@lucide/svelte/icons/x';
	import { untrack } from 'svelte';
	import { formatSize } from '../domain/format';
	import { AddForm } from '../state/add-form.svelte';
	import type { Dialog as OpenDialog } from '../state/dialogs.svelte';
	import { getApp } from './app';
	import FolderField from './FolderField.svelte';
	import { Button } from './kit/button';
	import * as Dialog from './kit/dialog';
	import { Input } from './kit/input';
	import { Switch } from './kit/switch';
	import { Textarea } from './kit/textarea';
	import { plural } from './names';
	import PrioritySelect from './PrioritySelect.svelte';

	let { dialog }: { dialog: Extract<OpenDialog, { kind: 'add' }> } = $props();
	const { connection, dialogs, notices, preferences, settings, torrents, view } = getApp();

	const form = new AddForm(torrents, {
		links: '',
		folder: preferences.recentFolders[0] ?? settings.value?.downloadFolder ?? '',
		start: settings.value?.startsAddedTorrents
	});

	// Dropping or pasting more while the sheet is open adds to what is already there.
	$effect(() => {
		const { files, links } = dialog;
		untrack(() => {
			if (links) form.links = [form.links.trim(), links].filter(Boolean).join('\n');
			void form.addFiles(files);
		});
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		const { added, duplicates, problems } = await form.submit();
		if (added > 0) {
			preferences.rememberFolder(form.folder.trim());
			notices.info(`Added ${plural(added)}`);
		}
		if (duplicates.length > 0) notices.info(`Already in the list: ${duplicates.join(', ')}`);
		if (problems.length === 0) dialogs.close();
	}

	function chooseFiles(event: Event & { currentTarget: HTMLInputElement }) {
		void form.addFiles([...(event.currentTarget.files ?? [])]);
		event.currentTarget.value = '';
	}
</script>

<Dialog.Root open onOpenChange={() => dialogs.close()}>
	<Dialog.Content class="max-h-[88dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>Add torrents</Dialog.Title>
			<Dialog.Description class="sr-only">
				Add magnet links, web addresses or .torrent files
			</Dialog.Description>
		</Dialog.Header>
		<form class="grid gap-4" onsubmit={submit}>
			<label class="grid gap-1.5">
				<span class="text-muted-foreground">Magnet links or web addresses, one per line</span>
				<Textarea bind:value={form.links} class="max-h-40 min-h-20 break-all" spellcheck={false} />
			</label>

			{#each form.files as file (file)}
				<fieldset class="min-w-0 rounded-lg bg-muted p-3">
					<div class="flex items-center gap-2">
						<span class="min-w-0 flex-1">
							<span class="block truncate font-medium">{file.metainfo.name}</span>
							<span class="text-muted-foreground">{formatSize(file.wantedSize)}</span>
						</span>
						<Button
							variant="ghost"
							size="icon"
							aria-label="Take out {file.metainfo.name}"
							onclick={() => form.removeFile(file)}
						>
							<X />
						</Button>
					</div>
					{#if file.metainfo.files.length > 1}
						<ul class="mt-2 max-h-44 overflow-y-auto border-t pt-2">
							{#each file.metainfo.files as entry, index (index)}
								<li>
									<label class="flex min-h-8 items-center gap-2.5">
										<input
											type="checkbox"
											class="size-4 accent-primary"
											bind:checked={file.wanted[index]}
										/>
										<span class="min-w-0 flex-1 truncate" title={entry.path}>{entry.path}</span>
										<span class="text-muted-foreground tabular-nums">{formatSize(entry.size)}</span>
									</label>
								</li>
							{/each}
						</ul>
					{/if}
				</fieldset>
			{/each}

			<label
				class="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-secondary font-medium focus-within:ring-3 focus-within:ring-ring"
			>
				<FilePlus class="size-4" aria-hidden="true" />
				Choose .torrent files
				<input type="file" accept=".torrent" multiple class="sr-only" onchange={chooseFiles} />
			</label>

			<FolderField bind:value={form.folder} />

			<div class="grid gap-4 sm:grid-cols-2">
				<label class="grid gap-1.5">
					<span class="text-muted-foreground">Labels, separated by commas</span>
					<Input bind:value={form.labels} list="labels" />
					<datalist id="labels">
						{#each view.choices.labels as { value } (value)}<option {value}></option>{/each}
					</datalist>
				</label>
				<PrioritySelect bind:value={form.priority} />
			</div>

			<label class="flex items-center justify-between">
				Start immediately
				<Switch bind:checked={form.start} />
			</label>

			{#if form.problems.length > 0}
				<ul class="grid gap-1 text-destructive wrap-anywhere" role="alert">
					{#each form.problems as problem, index (index)}<li>{problem}</li>{/each}
				</ul>
			{/if}

			<Button
				type="submit"
				size="lg"
				disabled={form.isEmpty || form.isSubmitting || !connection.isOnline}
			>
				{form.isSubmitting ? 'Adding…' : 'Add'}
			</Button>
		</form>
	</Dialog.Content>
</Dialog.Root>
