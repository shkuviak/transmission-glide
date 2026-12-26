/** Running totals: item `i` spans `offsets[i]` to `offsets[i + 1]`. */
export function offsetsOf(heights: readonly number[]): number[] {
	const offsets = [0];
	let total = 0;
	for (const height of heights) offsets.push((total += height));
	return offsets;
}

/** The range of items to render, `end` excluded, for what is on screen plus some margin. */
export function virtualWindow(
	offsets: readonly number[],
	scrollTop: number,
	viewportHeight: number,
	margin = 400
): { start: number; end: number } {
	const count = offsets.length - 1;
	const start = Math.max(0, firstAbove(offsets, scrollTop - margin) - 1);
	const end = Math.min(count, firstAbove(offsets, scrollTop + viewportHeight + margin));
	return { start: Math.min(start, count), end };
}

/** Index of the first offset greater than `value`. */
function firstAbove(offsets: readonly number[], value: number): number {
	let low = 0;
	let high = offsets.length;
	while (low < high) {
		const middle = (low + high) >> 1;
		if ((offsets[middle] ?? Infinity) > value) high = middle;
		else low = middle + 1;
	}
	return low;
}
