<script lang="ts">
	import type { DaemonSettings } from '../../domain/settings';
	import { getApp } from '../app';
	import NumberRow from './NumberRow.svelte';
	import SettingsGroup from './SettingsGroup.svelte';
	import SwitchRow from './SwitchRow.svelte';
	import TextRow from './TextRow.svelte';

	let { values }: { values: DaemonSettings } = $props();
	const { settings } = getApp();

	const SCRIPTS = [
		{ label: 'When a torrent is added', isOn: 'runsScriptWhenAdded', path: 'scriptWhenAdded' },
		{
			label: 'When a download is complete',
			isOn: 'runsScriptWhenDownloaded',
			path: 'scriptWhenDownloaded'
		},
		{ label: 'When seeding is done', isOn: 'runsScriptWhenSeeded', path: 'scriptWhenSeeded' }
	] as const;
</script>

<SettingsGroup title="Run a script" note="Scripts run on the daemon’s machine, as its user.">
	{#each SCRIPTS as { label, isOn, path } (path)}
		<SwitchRow
			{label}
			checked={values[isOn]}
			onchange={(checked) => settings.change({ [isOn]: checked })}
		/>
		{#if values[isOn]}
			<TextRow
				label="{label}, run"
				value={values[path]}
				pattern={{ source: '/.*', hint: 'An absolute path, starting with /' }}
				onchange={(text) => settings.change({ [path]: text })}
			/>
		{/if}
	{/each}
</SettingsGroup>

<SettingsGroup title="Storage">
	<NumberRow
		label="Disk cache"
		unit="MB"
		min={0}
		value={values.cacheSize}
		onchange={(cacheSize) => settings.change({ cacheSize })}
	/>
	<SwitchRow
		label="Delete .torrent files after adding them"
		note="Only files on the daemon’s machine, not on yours"
		checked={values.deletesTorrentFiles}
		onchange={(deletesTorrentFiles) => settings.change({ deletesTorrentFiles })}
	/>
</SettingsGroup>
