<script lang="ts">
	interface Props {
		label: string;
		/** Width in pixels of the pane to the right of this handle. */
		width: number;
		min: number;
		max: number;
		/** While moving, `isFinal` is false. */
		onresize: (width: number, isFinal: boolean) => void;
		onreset: () => void;
	}
	let { label, width, min, max, onresize, onreset }: Props = $props();

	const KEY_STEP = 24;
	let start = $state<{ readonly x: number; readonly width: number } | null>(null);

	const clamp = (value: number) => Math.round(Math.min(max, Math.max(min, value)));

	function startDrag(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.button !== 0) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		start = { x: event.clientX, width };
	}
	function drag(event: PointerEvent) {
		if (start) onresize(clamp(start.width + start.x - event.clientX), false);
	}
	function endDrag() {
		// A plain click changes nothing.
		if (start && start.width !== width) onresize(width, true);
		start = null;
	}
	function handleKeydown(event: KeyboardEvent) {
		const target = {
			ArrowLeft: width + KEY_STEP,
			ArrowRight: width - KEY_STEP,
			Home: min,
			End: max
		}[event.key];
		if (target === undefined) return;
		event.preventDefault();
		onresize(clamp(target), true);
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	class={[
		'absolute inset-y-0 -left-1.5 z-10 w-3 cursor-col-resize touch-none outline-none select-none',
		'after:absolute after:inset-y-0 after:left-1 after:w-1 after:transition-colors hover:after:bg-primary/40 focus-visible:after:bg-primary',
		start && 'after:bg-primary'
	]}
	role="separator"
	tabindex="0"
	aria-label={label}
	aria-orientation="vertical"
	aria-valuenow={width}
	aria-valuemin={min}
	aria-valuemax={max}
	title="Drag to resize, double-click to reset"
	onpointerdown={startDrag}
	onpointermove={drag}
	onpointerup={endDrag}
	onpointercancel={endDrag}
	ondblclick={onreset}
	onkeydown={handleKeydown}
></div>
