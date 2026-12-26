<script lang="ts">
	import {
		fromClockTime,
		toClockTime,
		type DaemonSettings,
		type Weekday
	} from '../../domain/settings';
	import { getApp } from '../app';
	import LimitRow from './LimitRow.svelte';
	import NumberRow from './NumberRow.svelte';
	import SettingsGroup from './SettingsGroup.svelte';
	import SwitchRow from './SwitchRow.svelte';

	let { values }: { values: DaemonSettings } = $props();
	const { settings } = getApp();

	const DAYS: readonly { day: Weekday; short: string; name: string }[] = [
		{ day: 1, short: 'Mo', name: 'Monday' },
		{ day: 2, short: 'Tu', name: 'Tuesday' },
		{ day: 3, short: 'We', name: 'Wednesday' },
		{ day: 4, short: 'Th', name: 'Thursday' },
		{ day: 5, short: 'Fr', name: 'Friday' },
		{ day: 6, short: 'Sa', name: 'Saturday' },
		{ day: 0, short: 'Su', name: 'Sunday' }
	];

	function toggleDay(day: Weekday) {
		const { slowModeDays: days } = values;
		void settings.change({
			slowModeDays: days.includes(day) ? days.filter((other) => other !== day) : [...days, day]
		});
	}

	const TIMES = [
		{ key: 'slowModeStart', label: 'From' },
		{ key: 'slowModeEnd', label: 'Until' }
	] as const;

	function saveTime(key: (typeof TIMES)[number]['key'], text: string) {
		const minutes = fromClockTime(text);
		if (minutes !== null && minutes !== values[key]) void settings.change({ [key]: minutes });
	}
</script>

<SettingsGroup title="Limits">
	<LimitRow
		label="Download"
		unit="KB/s"
		min={0}
		isOn={values.limitsDownload}
		value={values.downloadLimit}
		ontoggle={(limitsDownload) => settings.change({ limitsDownload })}
		onchange={(downloadLimit) => settings.change({ downloadLimit })}
	/>
	<LimitRow
		label="Upload"
		unit="KB/s"
		min={0}
		isOn={values.limitsUpload}
		value={values.uploadLimit}
		ontoggle={(limitsUpload) => settings.change({ limitsUpload })}
		onchange={(uploadLimit) => settings.change({ uploadLimit })}
	/>
</SettingsGroup>

<SettingsGroup
	title="Slow mode"
	note="Replaces the limits above while it is on. Transmission calls these alternative speed limits."
>
	<SwitchRow
		label="Slow mode"
		checked={values.isSlow}
		onchange={(isSlow) => settings.change({ isSlow })}
	/>
	<NumberRow
		label="Slow download"
		unit="KB/s"
		min={0}
		value={values.slowDownloadLimit}
		onchange={(slowDownloadLimit) => settings.change({ slowDownloadLimit })}
	/>
	<NumberRow
		label="Slow upload"
		unit="KB/s"
		min={0}
		value={values.slowUploadLimit}
		onchange={(slowUploadLimit) => settings.change({ slowUploadLimit })}
	/>
</SettingsGroup>

<SettingsGroup title="Schedule" note="Times are those of the daemon’s machine.">
	<SwitchRow
		label="Switch slow mode on and off by itself"
		checked={values.schedulesSlowMode}
		onchange={(schedulesSlowMode) => settings.change({ schedulesSlowMode })}
	/>
	{#if values.schedulesSlowMode}
		{#each TIMES as { key, label } (key)}
			<label class="flex min-h-11 items-center justify-between gap-4 py-1.5">
				{label}
				<input
					type="time"
					class="field"
					required
					value={toClockTime(values[key])}
					onchange={(event) => saveTime(key, event.currentTarget.value)}
				/>
			</label>
		{/each}
		<div class="flex justify-between gap-1 py-2.5" role="group" aria-label="Days">
			{#each DAYS as { day, short, name } (day)}
				{const isOn = $derived(values.slowModeDays.includes(day))}
				<button
					type="button"
					class={[
						'size-9 rounded-full text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring',
						isOn ? 'bg-primary text-primary-foreground' : 'bg-muted'
					]}
					aria-label={name}
					aria-pressed={isOn}
					onclick={() => toggleDay(day)}
				>
					{short}
				</button>
			{/each}
		</div>
	{/if}
</SettingsGroup>
