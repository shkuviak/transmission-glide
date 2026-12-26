<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { browserStorage, createApp, rpcUrlFor, setApp } from '#lib/ui/app.ts';
	import AppShell from '#lib/ui/AppShell.svelte';
	import { belongsToControl } from '#lib/ui/keyboard.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const navigation = {
		get isAtTorrents() {
			return page.route.id === '/';
		},
		goToTorrents: () => goto(resolve('/')),
		goToSettings: () => goto(resolve('/settings'))
	};
	const app = setApp(
		createApp({
			rpcUrl: rpcUrlFor(location.pathname),
			storage: browserStorage(),
			// Only where it does not cover the list.
			showDetails: matchMedia('(width >= 70rem)').matches,
			navigation
		})
	);

	onMount(() => app.connection.start());

	$effect(() => {
		const { theme } = app.preferences;
		if (theme === 'system') delete document.documentElement.dataset.theme;
		else document.documentElement.dataset.theme = theme;
	});

	function handleKeydown(event: KeyboardEvent) {
		if (event.defaultPrevented || app.dialogs.current !== null || belongsToControl(event)) return;
		if (app.commands.runShortcut(event)) event.preventDefault();
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>
<svelte:window onkeydown={handleKeydown} />
<svelte:document
	onvisibilitychange={() => app.connection.setVisible(document.visibilityState === 'visible')}
/>

<AppShell>{@render children()}</AppShell>
