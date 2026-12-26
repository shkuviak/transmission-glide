<script lang="ts">
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import { tick } from 'svelte';
	import type { CommandId } from '../commands/commands';
	import { getApp } from './app';
	import { buttonVariants } from './kit/button';
	import * as Menu from './kit/dropdown-menu';
	import { shortcutText } from './keyboard';

	interface Props {
		label: string;
		/** Groups of Commands, with a line in between. */
		groups: readonly (readonly CommandId[])[];
	}
	let { label, groups }: Props = $props();
	const { commands } = getApp();
	const DESTRUCTIVE: readonly CommandId[] = ['torrent.delete'];

	/** Closes first: the Command may open a dialog, which then takes the focus. */
	async function run(id: CommandId) {
		await tick();
		await commands.run(id);
	}
</script>

<Menu.Root>
	<Menu.Trigger
		class={buttonVariants({ variant: 'secondary', size: 'icon-lg' })}
		aria-label={label}
		title={label}
	>
		<Ellipsis />
	</Menu.Trigger>
	<Menu.Content align="end" class="w-64">
		{#each groups as group, index (index)}
			{#if index > 0}<Menu.Separator />{/if}
			{#each group as id (id)}
				{const command = $derived(commands.get(id))}
				<Menu.Item
					class="min-h-8"
					variant={DESTRUCTIVE.includes(id) ? 'destructive' : 'default'}
					disabled={!commands.isEnabled(id)}
					onSelect={() => run(id)}
				>
					{command.title}
					{#if command.shortcuts?.[0]}
						<Menu.Shortcut>{shortcutText(command.shortcuts[0])}</Menu.Shortcut>
					{/if}
				</Menu.Item>
			{/each}
		{/each}
	</Menu.Content>
</Menu.Root>
