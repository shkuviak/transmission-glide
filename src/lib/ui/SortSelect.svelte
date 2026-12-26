<script lang="ts">
	import { SORT_KEYS } from '../domain/arrange';
	import { getApp } from './app';
	import { SORT_NAMES } from './names';

	const { preferences } = getApp();
</script>

<select
	bind:value={preferences.sort}
	aria-label="Sort by"
	class="h-9 rounded-lg bg-muted px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring"
>
	{#each SORT_KEYS as key (key)}
		<option value={key}>{SORT_NAMES[key]}</option>
	{/each}
</select>
