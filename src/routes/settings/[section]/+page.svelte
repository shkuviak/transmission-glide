<script lang="ts">
	import { page } from '$app/state';
	import { toSection } from '#lib/ui/settings/sections.ts';
	import SettingsScreen from '#lib/ui/settings/SettingsScreen.svelte';
</script>

<SettingsScreen section={toSection(page.params.section)} />
