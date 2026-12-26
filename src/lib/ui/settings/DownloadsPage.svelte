<script lang="ts">
	import type { DaemonSettings } from '../../domain/settings';
	import { trackerListProblem } from '../../domain/tracker';
	import { getApp } from '../app';
	import { Textarea } from '../kit/textarea';
	import SettingsGroup from './SettingsGroup.svelte';
	import SwitchRow from './SwitchRow.svelte';
	import TextRow from './TextRow.svelte';

	let { values }: { values: DaemonSettings } = $props();
	const { settings } = getApp();

	const ABSOLUTE = { source: '/.*', hint: 'An absolute path, starting with /' };
	let trackerProblem = $state<string | null>(null);

	function saveTrackers(event: Event & { currentTarget: HTMLTextAreaElement }) {
		const list = event.currentTarget.value.trim();
		trackerProblem = trackerListProblem(list);
		if (trackerProblem === null && list !== values.defaultTrackers.trim()) {
			void settings.change({ defaultTrackers: list });
		}
	}
</script>

<SettingsGroup note="Torrents that are already there stay where they are.">
	<TextRow
		label="Download folder"
		value={values.downloadFolder}
		pattern={ABSOLUTE}
		required
		onchange={(downloadFolder) => settings.change({ downloadFolder })}
	/>
	<SwitchRow
		label="Start torrents when they are added"
		checked={values.startsAddedTorrents}
		onchange={(startsAddedTorrents) => settings.change({ startsAddedTorrents })}
	/>
</SettingsGroup>

<SettingsGroup title="Incomplete files">
	<SwitchRow
		label="Keep in another folder until complete"
		checked={values.usesIncompleteFolder}
		onchange={(usesIncompleteFolder) => settings.change({ usesIncompleteFolder })}
	/>
	{#if values.usesIncompleteFolder}
		<TextRow
			label="Folder for incomplete files"
			value={values.incompleteFolder}
			pattern={ABSOLUTE}
			required
			onchange={(incompleteFolder) => settings.change({ incompleteFolder })}
		/>
	{/if}
	<SwitchRow
		label="Add “.part” to their names"
		checked={values.marksPartialFiles}
		onchange={(marksPartialFiles) => settings.change({ marksPartialFiles })}
	/>
</SettingsGroup>

<SettingsGroup
	title="Default trackers"
	note="Used for every public torrent, besides its own. One address per line, with a blank line before fallbacks."
>
	<div class="py-2.5">
		<Textarea
			value={values.defaultTrackers.trim()}
			class="max-h-60 min-h-20 break-all"
			aria-label="Default trackers"
			aria-invalid={trackerProblem !== null}
			aria-describedby="default-trackers-problem"
			spellcheck={false}
			onchange={saveTrackers}
		/>
		<p
			id="default-trackers-problem"
			class="mt-1.5 text-sm text-destructive wrap-anywhere empty:hidden"
		>
			{trackerProblem}
		</p>
	</div>
</SettingsGroup>
