<script lang="ts">
	import { formatSize } from '../domain/format';
	import { getApp } from './app';
	import { Input } from './kit/input';

	let { value = $bindable() }: { value: string } = $props();
	const { daemon, daemonStatus, preferences, view } = getApp();
	const listId = $props.id();

	const folders = $derived([
		...new Set([
			...preferences.recentFolders,
			...(daemonStatus.info ? [daemonStatus.info.downloadFolder] : []),
			...view.choices.folders.map((choice) => choice.value)
		])
	]);

	let freeSpace = $state<number | null>(null);
	$effect(() => {
		const folder = value.trim();
		freeSpace = null;
		if (!folder.startsWith('/')) return;
		let isLatest = true;
		const timer = setTimeout(async () => {
			// Not knowing is fine: the folder may not exist yet.
			const bytes = await daemon.getFreeSpace(folder).catch(() => null);
			if (isLatest) freeSpace = bytes;
		}, 300);
		return () => {
			isLatest = false;
			clearTimeout(timer);
		};
	});
</script>

<label class="grid gap-1.5">
	<span class="flex justify-between text-muted-foreground">
		Folder
		{#if freeSpace !== null}<span>{formatSize(freeSpace)} free</span>{/if}
	</span>
	<Input
		bind:value
		list={listId}
		required
		pattern="/.*"
		title="An absolute path, starting with /"
	/>
	<datalist id={listId}>
		{#each folders as folder (folder)}<option value={folder}></option>{/each}
	</datalist>
</label>
