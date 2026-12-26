<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Minus from '@lucide/svelte/icons/minus';

	interface Props {
		/** Null when only part of what it stands for is checked. */
		checked: boolean | null;
		label: string;
		disabled?: boolean;
		/** Partly checked becomes checked. */
		onchange: (checked: boolean) => void;
	}
	let { checked, label, disabled = false, onchange }: Props = $props();
</script>

<!-- A native checkbox changes by itself, and would then disagree with a change that is refused. -->
<button
	type="button"
	role="checkbox"
	aria-checked={checked ?? 'mixed'}
	aria-label={label}
	{disabled}
	class={[
		'relative grid size-5 shrink-0 place-items-center rounded-md border-[1.5px] outline-none after:absolute after:-inset-2 focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50',
		checked === false
			? 'border-muted-foreground'
			: 'border-primary bg-primary text-primary-foreground'
	]}
	onclick={() => onchange(checked !== true)}
>
	{#if checked === null}
		<Minus class="size-3.5" strokeWidth={3} aria-hidden="true" />
	{:else if checked}
		<Check class="size-3.5" strokeWidth={3} aria-hidden="true" />
	{/if}
</button>
