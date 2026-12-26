<script lang="ts">
	import type { Theme } from '../../state/preferences.svelte';
	import { getApp } from '../app';
	import { canNotify, requestNotifications } from '../browser-notifier';
	import { Button } from '../kit/button';
	import { canOpenMagnetLinks, openMagnetLinksHere } from '../magnet-links';
	import ChoiceRow from './ChoiceRow.svelte';
	import SettingsGroup from './SettingsGroup.svelte';
	import SwitchRow from './SwitchRow.svelte';

	const { notices, preferences } = getApp();
	const THEMES: Record<Theme, string> = {
		system: 'Auto, like the system',
		light: 'Light',
		dark: 'Dark'
	};

	const NEEDS_HTTPS =
		'Browsers allow this only over HTTPS or on localhost, and this page is on neither.';

	/** Without permission, the app still tells what happened while it is on screen. */
	async function setNotifies(notifies: boolean) {
		preferences.notifies = notifies;
		if (notifies && canNotify && !(await requestNotifications())) {
			notices.info('The browser does not allow notifications. You will see them in the app only.');
		}
	}
</script>

<SettingsGroup title="Appearance">
	<ChoiceRow
		label="Theme"
		choices={THEMES}
		value={preferences.theme}
		onchange={(theme) => (preferences.theme = theme)}
	/>
	<SwitchRow
		label="Compact rows"
		checked={preferences.compact}
		onchange={(compact) => (preferences.compact = compact)}
	/>
</SettingsGroup>

<SettingsGroup
	title="Messages"
	note={canNotify
		? 'As a notification while the app is in the background. The app has to stay open.'
		: `Shown inside the app only. ${NEEDS_HTTPS}`}
>
	<SwitchRow
		label="Tell me about finished downloads and errors"
		checked={preferences.notifies}
		onchange={setNotifies}
	/>
</SettingsGroup>

<SettingsGroup
	title="Magnet links"
	note={canOpenMagnetLinks ? 'The browser asks you to confirm.' : NEEDS_HTTPS}
>
	<div class="flex min-h-11 items-center justify-between gap-4 py-1.5">
		<span>Open magnet links with this app</span>
		<Button
			variant="secondary"
			disabled={!canOpenMagnetLinks}
			onclick={() => notices.guard('Setting this up', openMagnetLinksHere)}
		>
			Set up
		</Button>
	</div>
</SettingsGroup>
