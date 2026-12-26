<script lang="ts">
	import { getApp } from './app';
	import * as Dialog from './kit/dialog';
	import { shortcutText } from './keyboard';

	const { commands, dialogs } = getApp();
	const withShortcut = commands.ids
		.map((id) => commands.get(id))
		.filter((command) => command.shortcuts !== undefined);
</script>

<Dialog.Root open onOpenChange={() => dialogs.close()}>
	<Dialog.Content class="max-h-[80dvh] overflow-y-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Keyboard shortcuts</Dialog.Title>
			<Dialog.Description class="sr-only">Every shortcut and what it does</Dialog.Description>
		</Dialog.Header>
		<dl class="divide-y rounded-lg bg-muted">
			{#each withShortcut as command (command.title)}
				<div class="flex min-h-10 items-center justify-between gap-4 px-3">
					<dt>{command.title}</dt>
					<dd class="flex gap-1.5">
						{#each command.shortcuts ?? [] as shortcut (shortcut)}
							<kbd class="rounded-md bg-popover px-1.5 py-0.5 font-mono text-xs whitespace-nowrap">
								{shortcutText(shortcut)}
							</kbd>
						{/each}
					</dd>
				</div>
			{/each}
		</dl>
	</Dialog.Content>
</Dialog.Root>
