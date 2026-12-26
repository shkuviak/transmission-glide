<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import NumberInput from './NumberInput.svelte';

	type Props = Omit<ComponentProps<typeof NumberInput>, 'id' | 'label'> & { label: string };
	let { label, ...input }: Props = $props();
	const id = $props.id();
</script>

<div class="flex min-h-11 items-center justify-between gap-4 py-1.5">
	<label for={id}>{label}</label>
	<NumberInput {id} {...input} />
</div>
