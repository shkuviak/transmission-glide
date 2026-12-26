<script lang="ts">
	interface Props {
		id?: string;
		/** For screen readers, when there is no `<label>`. */
		label?: string;
		unit?: string;
		value: number;
		min: number;
		max?: number;
		step?: number | 'any';
		/** Called when the user is done, and only with a valid number. */
		onchange: (value: number) => void;
	}
	let { id, label, unit, value, min, max, step = 1, onchange }: Props = $props();

	function commit({ currentTarget: input }: Event & { currentTarget: HTMLInputElement }) {
		if (input.reportValidity() && input.valueAsNumber !== value) onchange(input.valueAsNumber);
	}
</script>

<span class="flex shrink-0 items-center gap-1.5">
	<input
		{id}
		type="number"
		class="field w-24 text-right tabular-nums"
		aria-label={label}
		required
		{min}
		{max}
		{step}
		{value}
		onchange={commit}
	/>
	{#if unit}<span class="text-sm text-muted-foreground">{unit}</span>{/if}
</span>
