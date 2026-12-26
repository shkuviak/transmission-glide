<script lang="ts">
	import FolderInput from '@lucide/svelte/icons/folder-input';
	import Gauge from '@lucide/svelte/icons/gauge';
	import Tag from '@lucide/svelte/icons/tag';
	import { formatSize, formatSpeed } from '../domain/format';
	import { getApp } from './app';
	import CommandButton from './CommandButton.svelte';
	import FactList from './FactList.svelte';
	import { plural } from './names';

	const { selection } = getApp();
	const sum = (key: 'wantedSize' | 'downloadedSize' | 'downloadSpeed' | 'uploadSpeed') =>
		selection.targets.reduce((total, torrent) => total + torrent[key], 0);
</script>

<div class="grid gap-4 overflow-y-auto p-4">
	<h2 class="text-lg font-semibold tracking-tight">{plural(selection.targets.length)}</h2>
	<div class="flex flex-wrap gap-2">
		<CommandButton command="torrent.editLabels" icon={Tag} label="Labels" variant="secondary" />
		<CommandButton command="torrent.move" icon={FolderInput} label="Move" variant="secondary" />
		<CommandButton command="torrent.options" icon={Gauge} label="Limits" variant="secondary" />
	</div>
	<FactList
		title="In total"
		facts={[
			['Size', formatSize(sum('wantedSize'))],
			['Downloaded', formatSize(sum('downloadedSize'))],
			['Download speed', formatSpeed(sum('downloadSpeed'))],
			['Upload speed', formatSpeed(sum('uploadSpeed'))]
		]}
	/>
</div>
