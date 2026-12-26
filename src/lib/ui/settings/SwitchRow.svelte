<script lang="ts">
	import { Switch } from '../kit/switch';

	interface Props {
		label: string;
		note?: string;
		checked: boolean;
		onchange: (checked: boolean) => void;
	}
	let { label, note, checked, onchange }: Props = $props();
	const id = $props.id();
</script>

<div class="flex min-h-11 items-center justify-between gap-4 py-2">
	<label for={id} class="min-w-0">
		{label}
		{#if note}<span class="block text-sm text-muted-foreground">{note}</span>{/if}
	</label>
	<Switch {id} bind:checked={() => checked, onchange} />
</div>
