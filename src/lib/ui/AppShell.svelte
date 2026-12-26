<script lang="ts">
	import SunMoon from '@lucide/svelte/icons/sun-moon';
	import { formatSize, formatSpeed } from '../domain/format';
	import { getApp } from './app';
	import ConnectionBanner from './ConnectionBanner.svelte';
	import { Button } from './kit/button';
	import NoticeList from './NoticeList.svelte';
	import TorrentList from './TorrentList.svelte';

	const { commands, daemonStatus, torrents } = getApp();

	const downloadSpeed = $derived(torrents.all.reduce((sum, t) => sum + t.downloadSpeed, 0));
	const uploadSpeed = $derived(torrents.all.reduce((sum, t) => sum + t.uploadSpeed, 0));
</script>

<div class="flex h-dvh flex-col">
	<ConnectionBanner />
	<div class="flex min-h-0 flex-1">
		<aside
			class="hidden w-59 shrink-0 flex-col justify-end border-r bg-sidebar p-5 text-sm md:flex"
			aria-label="Daemon"
		>
			<dl class="grid grid-cols-[1fr_auto] gap-y-1.5 text-muted-foreground tabular-nums">
				<dt>Download</dt>
				<dd class="text-foreground">{formatSpeed(downloadSpeed)}</dd>
				<dt>Upload</dt>
				<dd class="text-foreground">{formatSpeed(uploadSpeed)}</dd>
				{#if daemonStatus.freeSpace !== null}
					<dt>Free space</dt>
					<dd class="text-foreground">{formatSize(daemonStatus.freeSpace)}</dd>
				{/if}
				{#if daemonStatus.info}
					<dt>Transmission</dt>
					<dd class="text-foreground">{daemonStatus.info.version}</dd>
				{/if}
			</dl>
		</aside>
		<main class="flex min-w-0 flex-1 flex-col bg-card">
			<header class="flex min-h-14 items-center justify-between border-b bg-background px-4">
				<h1 class="text-lg font-semibold tracking-tight">All torrents</h1>
				<Button
					variant="ghost"
					size="icon-lg"
					class="text-primary hover:text-primary"
					aria-label={commands.get('theme.cycle').title}
					title="{commands.get('theme.cycle').title} ({commands.get('theme.cycle').shortcut})"
					onclick={() => commands.run('theme.cycle')}
				>
					<SunMoon class="size-5" />
				</Button>
			</header>
			<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain">
				<TorrentList />
			</div>
		</main>
	</div>
	<NoticeList />
</div>
