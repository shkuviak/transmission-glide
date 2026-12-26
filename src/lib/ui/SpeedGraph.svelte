<script lang="ts">
	import { formatSpeed } from '../domain/format';

	interface Props {
		label: string;
		/** Bytes per second, oldest first. */
		values: readonly number[];
		class: string;
	}
	let { label, values, class: color }: Props = $props();

	const WIDTH = 100;
	const HEIGHT = 28;

	const path = $derived.by(() => {
		if (values.length < 2) return '';
		const peak = Math.max(...values, 1);
		const step = WIDTH / (values.length - 1);
		return (
			'M' +
			values
				.map(
					(value, i) =>
						`${(i * step).toFixed(1)} ${(HEIGHT - 1 - (value / peak) * (HEIGHT - 2)).toFixed(1)}`
				)
				.join('L')
		);
	});
</script>

<div>
	<div class="flex justify-between text-muted-foreground">
		<span>{label}</span>
		<span class="font-medium text-foreground tabular-nums">{formatSpeed(values.at(-1) ?? 0)}</span>
	</div>
	<svg
		class={['mt-1 h-7 w-full fill-none stroke-current stroke-[1.5]', color]}
		viewBox="0 0 {WIDTH} {HEIGHT}"
		preserveAspectRatio="none"
		aria-hidden="true"
	>
		<path d={path} vector-effect="non-scaling-stroke" stroke-linejoin="round" />
	</svg>
</div>
