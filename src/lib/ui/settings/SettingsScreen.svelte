<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { MediaQuery } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import { getApp } from '../app';
	import { Button } from '../kit/button';
	import AdvancedPage from './AdvancedPage.svelte';
	import AppearancePage from './AppearancePage.svelte';
	import DownloadsPage from './DownloadsPage.svelte';
	import GroupsPage from './GroupsPage.svelte';
	import NetworkPage from './NetworkPage.svelte';
	import QueuePage from './QueuePage.svelte';
	import { SECTIONS, SETTINGS_SECTIONS, type SettingsSection } from './sections';
	import SpeedPage from './SpeedPage.svelte';
	import StatisticsPage from './StatisticsPage.svelte';

	/** Null shows the list of sections, next to the first one where there is room. */
	let { section }: { section: SettingsSection | null } = $props();
	const { connection, settings } = getApp();

	const isPhone = new MediaQuery('width < 48rem');
	const shown = $derived(section ?? (isPhone.current ? null : SETTINGS_SECTIONS[0]));
	/** On phones, sections are one level deeper than their list. */
	const isDeep = $derived(isPhone.current && section !== null);
</script>

<div class="flex min-h-0 flex-1 flex-col bg-background">
	<header class="flex min-h-13 items-center gap-1 border-b px-2 md:px-3">
		<Button
			variant="ghost"
			size="lg"
			class="text-primary hover:text-primary"
			href={isDeep ? resolve('/settings') : resolve('/')}
		>
			<ChevronLeft class="size-5" />
			{isDeep ? 'Settings' : 'Torrents'}
		</Button>
		<h1 class={isDeep ? 'sr-only' : 'text-lg font-semibold tracking-tight'}>Settings</h1>
		{#if isDeep && shown}
			<h2 class="min-w-0 truncate text-lg font-semibold tracking-tight">{SECTIONS[shown].name}</h2>
		{/if}
	</header>
	<div class="flex min-h-0 flex-1">
		{#if !isDeep}
			<nav
				class="w-full shrink-0 overflow-y-auto p-2.5 md:w-59 md:border-r md:bg-sidebar"
				aria-label="Settings"
			>
				{#each SETTINGS_SECTIONS as item (item)}
					{const { name, icon: Icon } = $derived(SECTIONS[item])}
					<a
						class={[
							'flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring md:min-h-8.5',
							item === shown ? 'bg-accent font-medium' : 'hover:bg-accent/50'
						]}
						href={resolve('/settings/[section]', { section: item })}
						aria-current={item === shown ? 'page' : undefined}
					>
						<Icon class="size-4.5 shrink-0 text-primary" aria-hidden="true" />
						<span class="flex-1">{name}</span>
						<ChevronRight class="size-4 text-muted-foreground md:hidden" aria-hidden="true" />
					</a>
				{/each}
			</nav>
		{/if}
		{#if shown}
			<main class="min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 md:px-8">
				<div class="mx-auto max-w-xl pb-20">
					{#if !isDeep}
						<h2 class="mb-4 text-xl font-semibold tracking-tight">{SECTIONS[shown].name}</h2>
					{/if}
					{#if settings.value}
						<fieldset class="grid min-w-0 gap-6" disabled={!connection.isOnline}>
							<legend class="sr-only">{SECTIONS[shown].name}</legend>
							{#if shown === 'downloads'}
								<DownloadsPage values={settings.value} />
							{:else if shown === 'speed'}
								<SpeedPage values={settings.value} />
							{:else if shown === 'queue'}
								<QueuePage values={settings.value} />
							{:else if shown === 'network'}
								<NetworkPage values={settings.value} />
							{:else if shown === 'groups'}
								<GroupsPage />
							{:else if shown === 'advanced'}
								<AdvancedPage values={settings.value} />
							{:else if shown === 'appearance'}
								<AppearancePage />
							{:else}
								<StatisticsPage />
							{/if}
						</fieldset>
					{:else if connection.status !== 'lost'}
						<p class="text-muted-foreground">Loading…</p>
					{/if}
				</div>
			</main>
		{/if}
	</div>
</div>
