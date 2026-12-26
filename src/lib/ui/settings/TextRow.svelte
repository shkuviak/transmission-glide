<script lang="ts">
	interface Props {
		label: string;
		value: string;
		placeholder?: string;
		/** A regular expression for the whole text, and how to explain it. */
		pattern?: { source: string; hint: string };
		required?: boolean;
		/** Called when the user is done, and only with valid text. */
		onchange: (value: string) => void;
	}
	let { label, value, placeholder, pattern, required = false, onchange }: Props = $props();
	const id = $props.id();

	function commit({ currentTarget: input }: Event & { currentTarget: HTMLInputElement }) {
		const text = input.value.trim();
		if (input.reportValidity() && text !== value) onchange(text);
	}
</script>

<div class="grid gap-1.5 py-2.5">
	<label for={id}>{label}</label>
	<input
		{id}
		type="text"
		class="field w-full"
		{value}
		{placeholder}
		{required}
		pattern={pattern?.source}
		title={pattern?.hint}
		spellcheck="false"
		autocomplete="off"
		onchange={commit}
	/>
</div>
