<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { Switch } from '../kit/switch';
	import NumberInput from './NumberInput.svelte';

	type Props = Omit<ComponentProps<typeof NumberInput>, 'id' | 'label'> & {
		label: string;
		isOn: boolean;
		ontoggle: (isOn: boolean) => void;
	};
	let { label, isOn, ontoggle, ...input }: Props = $props();
	const id = $props.id();
</script>

<!-- The number stays visible while the limit is off: it comes back when it is switched on. -->
<div class="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5">
	<label for={id}>{label}</label>
	<span class="ml-auto flex items-center gap-3">
		<span class={[!isOn && 'text-muted-foreground']}>
			<NumberInput label="{label}{input.unit ? ` in ${input.unit}` : ''}" {...input} />
		</span>
		<Switch {id} bind:checked={() => isOn, ontoggle} />
	</span>
</div>
