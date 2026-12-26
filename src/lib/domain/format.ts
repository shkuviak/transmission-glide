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

/** The largest unit only: "3 min", "2 h", "5 d". */
function formatSpan(seconds: number): string {
	if (seconds < 60) return `${Math.round(seconds)} s`;
	if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
	if (seconds < 86_400) return `${Math.round(seconds / 3600)} h`;
	return `${Math.round(seconds / 86_400)} d`;
}

/** "in 5 min" or "3 h ago". Clocks differ a little, so anything very close is "now". */
export function formatWhen(date: Date, now: Date = new Date()): string {
	const seconds = (date.getTime() - now.getTime()) / 1000;
	if (Math.abs(seconds) < 5) return 'now';
	return seconds > 0 ? `in ${formatSpan(seconds)}` : `${formatSpan(-seconds)} ago`;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

export function formatDate(date: Date): string {
	return dateFormat.format(date);
}

export function formatDuration(seconds: number): string {
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes} min`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours} h ${minutes % 60} min`;
	return `${Math.floor(hours / 24)} d ${hours % 24} h`;
}
