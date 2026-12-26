<script lang="ts">
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import Check from '@lucide/svelte/icons/check';
	import Clock from '@lucide/svelte/icons/clock';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import Folder from '@lucide/svelte/icons/folder';
	import Globe from '@lucide/svelte/icons/globe';
	import List from '@lucide/svelte/icons/list';
	import Moon from '@lucide/svelte/icons/moon';
	import Pause from '@lucide/svelte/icons/pause';
	import Settings from '@lucide/svelte/icons/settings';
	import Sun from '@lucide/svelte/icons/sun';
	import SunMoon from '@lucide/svelte/icons/sun-moon';
	import Tag from '@lucide/svelte/icons/tag';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import Turtle from '@lucide/svelte/icons/turtle';
	import Zap from '@lucide/svelte/icons/zap';
	import type { Choice, StateFilter } from '../domain/filter';
	import { formatSize } from '../domain/format';
	import type { Theme } from '../state/preferences.svelte';
	import { getApp } from './app';
	import CommandButton from './CommandButton.svelte';
	import { STATE_FILTER_NAMES } from './names';
	import SortSelect from './SortSelect.svelte';
	import SpeedGraph from './SpeedGraph.svelte';

	let { onchoose }: { onchoose: () => void } = $props();
	const { daemonStatus, preferences, settings, speeds, view } = getApp();

	const STATE_ICONS: Record<StateFilter, typeof List> = {
		all: List,
		active: Zap,
		downloading: ArrowDown,
		seeding: ArrowUp,
		stopped: Pause,
		queued: Clock,
		verifying: Check,
		stalled: Ellipsis,
		error: TriangleAlert
	};

	const THEME_ICONS: Record<Theme, typeof List> = { system: SunMoon, light: Sun, dark: Moon };

	const GROUPS = [
		{ key: 'label', title: 'Labels', icon: Tag, choices: () => view.choices.labels },
		{ key: 'tracker', title: 'Trackers', icon: Globe, choices: () => view.choices.trackers },
		{ key: 'folder', title: 'Folders', icon: Folder, choices: () => view.choices.folders }
	] as const;

	/** Choosing the same value again removes that filter. */
	function choose(key: (typeof GROUPS)[number]['key'], value: string) {
		view.narrow({ [key]: view.filter[key] === value ? null : value });
		onchoose();
	}

	function chooseState(state: StateFilter) {
		view.narrow({ state });
		onchoose();
	}
</script>

{#snippet choiceButton(
	Icon: typeof List,
	name: string,
	{ count }: Choice<unknown>,
	isChosen: boolean,
	onclick: () => void
)}
	<button
		type="button"
		class={[
			'flex min-h-8.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring',
			isChosen ? 'bg-accent font-medium' : 'hover:bg-accent/50'
		]}
		aria-pressed={isChosen}
		title={name}
		{onclick}
	>
		<Icon class="size-4.5 shrink-0 text-primary" aria-hidden="true" />
		<span class="min-w-0 flex-1 truncate">{name}</span>
		<span class="text-sm text-muted-foreground tabular-nums">{count}</span>
	</button>
{/snippet}

<!-- On wide screens this is in the toolbar. -->
<div class="flex items-center justify-between px-5 pt-4 md:hidden">
	<span aria-hidden="true">Sort by</span>
	<SortSelect />
</div>
<nav class="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5 pt-4" aria-label="Filters">
	{#each view.choices.states as choice (choice.value)}
		{@render choiceButton(
			STATE_ICONS[choice.value],
			STATE_FILTER_NAMES[choice.value],
			choice,
			view.filter.state === choice.value,
			() => chooseState(choice.value)
		)}
	{/each}
	{#each GROUPS as { key, title, icon, choices } (key)}
		{#if choices().length > 0}
			<h2 class="px-2.5 pt-4 pb-1 text-xs font-semibold text-muted-foreground">{title}</h2>
			{#each choices() as choice (choice.value)}
				{@render choiceButton(icon, choice.value, choice, view.filter[key] === choice.value, () =>
					choose(key, choice.value)
				)}
			{/each}
		{/if}
	{/each}
</nav>
<section class="grid grid-cols-1 gap-2 border-t px-5 py-4 text-sm" aria-label="Daemon">
	<SpeedGraph
		label="Download"
		values={speeds.samples.map((sample) => sample.download)}
		class="text-primary"
	/>
	<SpeedGraph
		label="Upload"
		values={speeds.samples.map((sample) => sample.upload)}
		class="text-success"
	/>
	{#if daemonStatus.freeSpace !== null}
		<div class="flex justify-between text-muted-foreground">
			<span>Free space</span>
			<span class="font-medium text-foreground tabular-nums">
				{formatSize(daemonStatus.freeSpace)}
			</span>
		</div>
	{/if}
	{#if daemonStatus.version !== null}
		<div class="flex justify-between text-muted-foreground">
			<span>Transmission</span>
			<span>{daemonStatus.version}</span>
		</div>
	{/if}
	<div class="-mx-2 mt-1 flex">
		<CommandButton
			command="settings.toggleSlowMode"
			icon={Turtle}
			label="Slow"
			pressed={settings.value?.isSlow ?? false}
			class={['flex-1 px-1.5', settings.value?.isSlow && 'bg-accent dark:bg-accent']}
		/>
		<CommandButton command="settings.open" icon={Settings} label="Settings" class="flex-1 px-1.5" />
		<CommandButton command="theme.cycle" icon={THEME_ICONS[preferences.theme]} />
	</div>
</section>
