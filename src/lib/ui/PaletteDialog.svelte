<script lang="ts">
	import ListFilter from '@lucide/svelte/icons/list-filter';
	import Zap from '@lucide/svelte/icons/zap';
	import File from '@lucide/svelte/icons/file-down';
	import Settings from '@lucide/svelte/icons/settings';
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { CommandId } from '../commands/commands';
	import { createMatcher, NO_FILTER, type TorrentFilter } from '../domain/filter';
	import type { Torrent } from '../domain/torrent';
	import { getApp } from './app';
	import * as Command from './kit/command';
	import * as Dialog from './kit/dialog';
	import { shortcutText } from './keyboard';
	import { SECTIONS, SETTINGS_SECTIONS } from './settings/sections';
	import { plural, STATE_FILTER_NAMES, STATE_NAMES } from './names';

	const { commands, dialogs, navigation, selection, torrents, view } = getApp();
	const MAX_TORRENTS = 8;

	let query = $state('');
	let hasRun = false;

	const words = $derived(query.toLowerCase().split(/\s+/).filter(Boolean));
	const matches = (text: string) => words.every((word) => text.toLowerCase().includes(word));

	const available = $derived(
		commands.ids
			.filter((id) => id !== 'palette.open' && commands.isEnabled(id))
			.map((id) => ({ id, ...commands.get(id) }))
			.filter((command) => matches(command.title))
	);
	const forTargets = $derived(available.filter((command) => command.scope === 'torrent'));
	const general = $derived(available.filter((command) => command.scope === 'app'));
	const targetName = $derived(
		selection.targets.length === 1
			? selection.targets[0]?.name
			: `${plural(selection.targets.length)} selected`
	);

	const found = $derived(
		words.length === 0
			? []
			: torrents.all.filter(createMatcher({ ...NO_FILTER, search: query })).slice(0, MAX_TORRENTS)
	);

	const filters = $derived(
		[
			...view.choices.states.map(({ value }) => ({
				name: STATE_FILTER_NAMES[value],
				change: { state: value } as Partial<TorrentFilter>
			})),
			...view.choices.labels.map(({ value }) => ({
				name: `Label: ${value}`,
				change: { label: value } as Partial<TorrentFilter>
			})),
			...view.choices.trackers.map(({ value }) => ({
				name: `Tracker: ${value}`,
				change: { tracker: value } as Partial<TorrentFilter>
			})),
			...view.choices.folders.map(({ value }) => ({
				name: `Folder: ${value}`,
				change: { folder: value } as Partial<TorrentFilter>
			}))
		].filter((filter) => matches(filter.name))
	);

	const pages = $derived(
		SETTINGS_SECTIONS.map((section) => ({ section, name: `Settings: ${SECTIONS[section].name}` }))
			// Without a query, one Command leads to all of them.
			.filter(({ name }) => words.length > 0 && matches(name))
	);

	/** Closes first: the action may open another dialog or move the focus. */
	async function closeAnd(action: () => void | Promise<void>) {
		hasRun = true;
		dialogs.close();
		await tick();
		await action();
	}

	const run = (id: CommandId) => closeAnd(() => void commands.run(id));

	const show = (torrent: Torrent) =>
		closeAnd(async () => {
			await navigation.goToTorrents();
			if (!view.visible.includes(torrent)) view.showAll();
			selection.focus(torrent.id);
			selection.revealRequests++;
		});
</script>

{#snippet commandItem(command: (typeof available)[number])}
	<Command.Item value={command.id} onSelect={() => run(command.id)}>
		<Zap class="text-primary" aria-hidden="true" />
		<span class="flex-1">{command.title}</span>
		{#if command.shortcuts?.[0]}
			<Command.Shortcut>{shortcutText(command.shortcuts[0])}</Command.Shortcut>
		{/if}
	</Command.Item>
{/snippet}

<Dialog.Root open onOpenChange={() => dialogs.close()}>
	<Dialog.Content
		class="top-[12dvh] translate-y-0 overflow-hidden bg-popover/90 p-0 backdrop-blur-xl sm:max-w-xl"
		showCloseButton={false}
		onCloseAutoFocus={(event) => {
			if (hasRun) event.preventDefault();
		}}
	>
		<Dialog.Header class="sr-only">
			<Dialog.Title>Command palette</Dialog.Title>
			<Dialog.Description>Search torrents, commands and filters</Dialog.Description>
		</Dialog.Header>
		<Command.Root shouldFilter={false} class="bg-transparent" label="Command palette">
			<Command.Input
				bind:value={query}
				placeholder="Search torrents, commands and filters"
				aria-controls="palette-results"
			/>
			<Command.List id="palette-results" class="max-h-[60dvh]">
				<Command.Empty>Nothing found.</Command.Empty>
				{#if forTargets.length > 0}
					<Command.Group heading={targetName}>
						{#each forTargets as command (command.id)}{@render commandItem(command)}{/each}
					</Command.Group>
				{/if}
				{#if found.length > 0}
					<Command.Group heading="Torrents">
						{#each found as torrent (torrent.id)}
							<Command.Item value={torrent.id} onSelect={() => show(torrent)}>
								<File class="text-primary" aria-hidden="true" />
								<span class="min-w-0 flex-1 truncate">{torrent.name}</span>
								<span class="text-muted-foreground">{STATE_NAMES[torrent.state]}</span>
							</Command.Item>
						{/each}
					</Command.Group>
				{/if}
				{#if general.length > 0}
					<Command.Group heading="Commands">
						{#each general as command (command.id)}{@render commandItem(command)}{/each}
					</Command.Group>
				{/if}
				{#if pages.length > 0}
					<Command.Group heading="Settings">
						{#each pages as { section, name } (section)}
							<Command.Item
								value={name}
								onSelect={() => closeAnd(() => goto(resolve('/settings/[section]', { section })))}
							>
								<Settings class="text-primary" aria-hidden="true" />
								<span class="flex-1">{name}</span>
							</Command.Item>
						{/each}
					</Command.Group>
				{/if}
				{#if filters.length > 0}
					<Command.Group heading="Filters">
						{#each filters as filter (filter.name)}
							<Command.Item
								value={filter.name}
								onSelect={() =>
									closeAnd(async () => {
										await navigation.goToTorrents();
										view.narrow(filter.change);
									})}
							>
								<ListFilter class="text-primary" aria-hidden="true" />
								<span class="min-w-0 flex-1 truncate">{filter.name}</span>
							</Command.Item>
						{/each}
					</Command.Group>
				{/if}
			</Command.List>
		</Command.Root>
	</Dialog.Content>
</Dialog.Root>
