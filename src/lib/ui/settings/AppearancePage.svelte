<script lang="ts">
	import type { Theme } from '../../state/preferences.svelte';
	import { getApp } from '../app';
	import ChoiceRow from './ChoiceRow.svelte';
	import SettingsGroup from './SettingsGroup.svelte';
	import SwitchRow from './SwitchRow.svelte';

	const { preferences } = getApp();
	const THEMES: Record<Theme, string> = {
		system: 'Same as the system',
		light: 'Light',
		dark: 'Dark'
	};
</script>

<SettingsGroup note="These are kept in this browser only.">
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
