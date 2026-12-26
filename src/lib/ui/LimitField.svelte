<script lang="ts" generics="Mode extends string">
	interface Props {
		label: string;
		unit?: string;
		/** A mode, a number of its own, or undefined when several Torrents differ. */
		value: Mode | number | undefined;
		modes: Record<Mode, string>;
		/** The choice that comes with a number, and the number it starts with. */
		own: { name: string; initial: number };
		min: number;
		step?: number | 'any';
		onchange: (value: Mode | number) => void;
	}
	let { label, unit, value, modes, own, min, step = 1, onchange }: Props = $props();

	const OWN = 'own';
	const mode = $derived(typeof value === 'number' ? OWN : value);

	const choose = (chosen: string | undefined) =>
		onchange(chosen === OWN ? own.initial : (chosen as Mode));
</script>

<div class="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5">
	<span>{label}</span>
	<span class="flex items-center gap-2">
		{#if typeof value === 'number'}
			<input
				type="number"
				class="h-8 w-20 rounded-lg border bg-popover px-2 text-right tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring"
				aria-label="{label}{unit ? ` in ${unit}` : ''}"
				required
				{min}
				{step}
				{value}
				oninput={(event) => {
					const { valueAsNumber } = event.currentTarget;
					// An empty field is on its way to a number; the form refuses to submit it.
					if (!Number.isNaN(valueAsNumber)) onchange(valueAsNumber);
				}}
			/>
			{#if unit}<span class="text-muted-foreground">{unit}</span>{/if}
		{/if}
		<select
			bind:value={() => mode, choose}
			aria-label={label}
			class="h-8 rounded-lg border bg-popover px-2 outline-none focus-visible:ring-3 focus-visible:ring-ring"
		>
			{#if mode === undefined}<option value={undefined} disabled>Different values</option>{/if}
			{#each Object.entries(modes) as [key, name] (key)}<option value={key}>{name}</option>{/each}
			<option value={OWN}>{own.name}</option>
		</select>
	</span>
</div>
