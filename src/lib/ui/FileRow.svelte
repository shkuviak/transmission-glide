<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import { tick } from 'svelte';
	import { splitFileName, type FileChange, type FileNode } from '../domain/files';
	import { formatPercent, formatSize } from '../domain/format';
	import { PRIORITIES, type Priority } from '../domain/priority';
	import type { Torrent } from '../domain/torrent';
	import { getApp } from './app';
	import Checkbox from './Checkbox.svelte';
	import { buttonVariants } from './kit/button';
	import * as Menu from './kit/dropdown-menu';
	import { PRIORITY_NAMES } from './names';

	interface Props {
		node: FileNode;
		torrent: Torrent;
		depth: number;
		isOpen: boolean;
		ontoggle: () => void;
	}
	let { node, torrent, depth, isOpen, ontoggle }: Props = $props();
	const { connection, details, dialogs, notices } = getApp();

	const summary = $derived.by(() => {
		const parts = [formatSize(node.size)];
		if (node.size > 0) parts.push(formatPercent(node.downloadedSize / node.size));
		if (node.priority === null) parts.push('mixed priorities');
		else if (node.priority !== 'normal') {
			parts.push(`${PRIORITY_NAMES[node.priority].toLowerCase()} priority`);
		}
		return parts.join(' · ');
	});

	const name = $derived(splitFileName(node.name));

	const change = (change: FileChange) =>
		notices.guard('Changing the files', () =>
			details.files.change(
				node.files.map((file) => file.index),
				change
			)
		);

	/** Lets the menu close first, so that the dialog keeps the focus. */
	async function rename() {
		await tick();
		dialogs.open({ kind: 'rename', torrent, path: node.path, name: node.name });
	}
</script>

{#snippet text()}
	<span class="min-w-0 flex-1 text-left">
		<span
			class={['flex whitespace-pre', node.wanted === false && 'text-muted-foreground']}
			title={node.name}
		>
			<span class="truncate">{name.start}</span><span class="shrink-0">{name.end}</span>
		</span>
		<span class="block truncate text-xs text-muted-foreground tabular-nums">{summary}</span>
	</span>
{/snippet}

<div class="flex h-12 items-center gap-2.5" style:padding-left="{Math.min(depth, 6) * 14}px">
	<Checkbox
		label="Download {node.name}"
		checked={node.wanted}
		disabled={!connection.isOnline}
		onchange={(wanted) => change({ wanted })}
	/>
	{#if node.children}
		<button
			type="button"
			class="flex min-w-0 flex-1 items-center gap-1.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring"
			aria-expanded={isOpen}
			onclick={ontoggle}
		>
			<ChevronRight
				class={[
					'size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
					isOpen && 'rotate-90'
				]}
				aria-hidden="true"
			/>
			{@render text()}
		</button>
	{:else}
		{@render text()}
	{/if}
	<Menu.Root>
		<Menu.Trigger
			class={buttonVariants({ variant: 'ghost', size: 'icon' })}
			aria-label="Options for {node.name}"
		>
			<Ellipsis class="text-muted-foreground" />
		</Menu.Trigger>
		<Menu.Content align="end" class="w-48">
			<Menu.RadioGroup
				value={node.priority ?? ''}
				onValueChange={(priority) => change({ priority: priority as Priority })}
			>
				{#each PRIORITIES as priority (priority)}
					<Menu.RadioItem
						class="min-h-8"
						value={priority}
						disabled={!connection.isOnline}
						closeOnSelect
					>
						{PRIORITY_NAMES[priority]} priority
					</Menu.RadioItem>
				{/each}
			</Menu.RadioGroup>
			<Menu.Separator />
			<Menu.Item class="min-h-8" disabled={!connection.isOnline} onSelect={rename}>
				Rename
			</Menu.Item>
		</Menu.Content>
	</Menu.Root>
</div>
