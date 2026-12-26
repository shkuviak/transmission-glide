<script lang="ts" generics="Value extends string">
	interface Props {
		label: string;
		value: Value;
		choices: Record<Value, string>;
		onchange: (value: Value) => void;
	}
	let { label, value, choices, onchange }: Props = $props();
	const names = $derived(Object.entries(choices) as [Value, string][]);
</script>

<label class="flex min-h-11 items-center justify-between gap-4 py-1.5">
	{label}
	<select class="field" bind:value={() => value, onchange}>
		{#each names as [key, name] (key)}<option value={key}>{name}</option>{/each}
	</select>
</label>
