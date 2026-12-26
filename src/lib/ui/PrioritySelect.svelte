<script lang="ts">
	import { PRIORITIES, type Priority } from '../domain/priority';
	import { PRIORITY_NAMES } from './names';

	interface Props {
		/** Undefined when several Torrents differ. */
		value: Priority | undefined;
	}
	let { value = $bindable() }: Props = $props();
</script>

<label class="grid gap-1.5">
	<span class="text-muted-foreground">Priority</span>
	<select
		bind:value
		class="h-8 rounded-lg border bg-popover px-2 outline-none focus-visible:ring-3 focus-visible:ring-ring"
	>
		{#if value === undefined}<option value={undefined} disabled>Different values</option>{/if}
		{#each PRIORITIES as priority (priority)}
			<option value={priority}>{PRIORITY_NAMES[priority]}</option>
		{/each}
	</select>
</label>
