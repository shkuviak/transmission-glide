<script lang="ts">
	import type { DaemonSettings } from '../../domain/settings';
	import { getApp } from '../app';
	import LimitRow from './LimitRow.svelte';
	import SettingsGroup from './SettingsGroup.svelte';

	let { values }: { values: DaemonSettings } = $props();
	const { settings } = getApp();
</script>

<SettingsGroup title="Stop seeding" note="A torrent can have limits of its own.">
	<LimitRow
		label="At ratio"
		min={0}
		step="any"
		isOn={values.limitsRatio}
		value={values.ratioLimit}
		ontoggle={(limitsRatio) => settings.change({ limitsRatio })}
		onchange={(ratioLimit) => settings.change({ ratioLimit })}
	/>
	<LimitRow
		label="When idle"
		unit="min"
		min={1}
		max={65535}
		isOn={values.limitsIdle}
		value={values.idleLimit}
		ontoggle={(limitsIdle) => settings.change({ limitsIdle })}
		onchange={(idleLimit) => settings.change({ idleLimit })}
	/>
</SettingsGroup>

<SettingsGroup title="Queue" note="Torrents beyond these numbers wait for their turn.">
	<LimitRow
		label="Downloads at once"
		min={1}
		isOn={values.limitsDownloads}
		value={values.maxDownloads}
		ontoggle={(limitsDownloads) => settings.change({ limitsDownloads })}
		onchange={(maxDownloads) => settings.change({ maxDownloads })}
	/>
	<LimitRow
		label="Seeding at once"
		min={1}
		isOn={values.limitsSeeds}
		value={values.maxSeeds}
		ontoggle={(limitsSeeds) => settings.change({ limitsSeeds })}
		onchange={(maxSeeds) => settings.change({ maxSeeds })}
	/>
	<LimitRow
		label="Don’t count torrents idle for"
		unit="min"
		min={1}
		isOn={values.skipsStalled}
		value={values.stalledMinutes}
		ontoggle={(skipsStalled) => settings.change({ skipsStalled })}
		onchange={(stalledMinutes) => settings.change({ stalledMinutes })}
	/>
</SettingsGroup>
