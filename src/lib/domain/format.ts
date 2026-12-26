const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];

/** Decimal units, as Transmission uses. */
export function formatSize(bytes: number): string {
	let value = bytes;
	let unit = 0;
	while (value >= 999.5 && unit < UNITS.length - 1) {
		value /= 1000;
		unit++;
	}
	const digits = unit === 0 || value >= 99.95 ? 0 : 1;
	return `${value.toFixed(digits)} ${UNITS[unit]}`;
}

export function formatSpeed(bytesPerSecond: number): string {
	return `${formatSize(bytesPerSecond)}/s`;
}

/** Rounds down, so 100% always means complete. */
export function formatPercent(fraction: number): string {
	return `${Math.floor(fraction * 100)}%`;
}

export function formatRatio(ratio: number | null): string {
	if (ratio === null) return '–';
	return ratio === Infinity ? '∞' : ratio.toFixed(2);
}

export function formatTimeLeft(seconds: number): string {
	if (seconds < 60) return 'under a minute left';
	const minutes = Math.round(seconds / 60);
	if (minutes < 60) return `${minutes} min left`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours} h ${minutes % 60} min left`;
	return `${Math.floor(hours / 24)} d ${hours % 24} h left`;
}
