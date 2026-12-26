<script lang="ts">
	import { formatDuration, formatRatio, formatSize } from '../../domain/format';
	import type { Usage } from '../../domain/settings';
	import { getApp } from '../app';
	import FactList from '../FactList.svelte';

	const { daemon } = getApp();

	const factsOf = (usage: Usage): [string, string][] => [
		['Downloaded', formatSize(usage.downloaded)],
		['Uploaded', formatSize(usage.uploaded)],
		['Ratio', formatRatio(usage.downloaded > 0 ? usage.uploaded / usage.downloaded : null)],
		['Files added', String(usage.addedFiles)],
		['Running for', formatDuration(usage.runningSeconds)]
	];
</script>

{#await daemon.getStatistics() then { current, total, starts }}
	<FactList title="Since the daemon started" facts={factsOf(current)} />
	<FactList title="In total" facts={[...factsOf(total), ['Daemon starts', String(starts)]]} />
{:catch error}
	<p class="text-destructive">{error instanceof Error ? error.message : String(error)}</p>
{/await}
