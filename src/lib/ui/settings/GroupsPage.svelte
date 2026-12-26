<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { formatSpeed } from '../../domain/format';
	import type { BandwidthGroup } from '../../domain/settings';
	import { getApp } from '../app';
	import { Button } from '../kit/button';
	import SettingsGroup from './SettingsGroup.svelte';

	const { daemon, dialogs, notices } = getApp();

	let groups = $state.raw<readonly BandwidthGroup[] | null>(null);

	// Now, and again whenever the dialog that changes them has closed.
	$effect(() => {
		if (dialogs.current !== null) return;
		void notices.guard('Loading the groups', async () => {
			groups = await daemon.getGroups();
		});
	});

	const speed = (limit: number | null) => (limit === null ? 'no limit' : formatSpeed(limit * 1000));
</script>

{#if groups && groups.length > 0}
	<SettingsGroup
		note="Put torrents in a group with “Limits and priority”. Transmission 4.0 has no way to remove a group."
	>
		{#each groups as group (group.name)}
			<button
				type="button"
				class="flex min-h-13 w-full items-center gap-3 rounded-md py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
				onclick={() => dialogs.open({ kind: 'group', group })}
			>
				<span class="min-w-0 flex-1">
					<span class="block truncate">{group.name}</span>
					<span class="block text-sm text-muted-foreground tabular-nums">
						Download {speed(group.downloadLimit)} · upload {speed(group.uploadLimit)}
					</span>
				</span>
				<ChevronRight class="size-4 text-muted-foreground" aria-hidden="true" />
			</button>
		{/each}
	</SettingsGroup>
{:else if groups}
	<p class="text-muted-foreground">
		The torrents in a group share one speed limit. There are no groups yet.
	</p>
{/if}
<Button
	size="lg"
	variant="secondary"
	class="justify-self-start"
	onclick={() => dialogs.open({ kind: 'group', group: null })}
>
	New group
</Button>
