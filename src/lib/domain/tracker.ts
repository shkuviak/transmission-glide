export interface Tracker {
	readonly id: number;
	/** Trackers in one tier are alternatives for each other. Starts at 0. */
	readonly tier: number;
	readonly url: string;
	/** Used only when the others in its tier fail. */
	readonly isBackup: boolean;
	readonly isAnnouncing: boolean;
	/** The last contact, or null when there has been none. */
	readonly lastAnnounce: {
		readonly at: Date;
		/** What went wrong, or null after a success. */
		readonly problem: string | null;
	} | null;
	/** Null when no announce is planned, for example because the Torrent is stopped. */
	readonly nextAnnounceAt: Date | null;
	/** Null when the tracker does not say. */
	readonly seeders: number | null;
	readonly downloaders: number | null;
}

/** Why the Daemon would refuse this list of trackers, or null when it would not. */
export function trackerListProblem(text: string): string | null {
	for (const line of text.split('\n')) {
		const url = line.trim();
		if (url && !isTrackerUrl(url)) return `Not a tracker address: ${url}`;
	}
	return null;
}

function isTrackerUrl(text: string): boolean {
	return /^(https?|udp):\/\/[^\s/]+/i.test(text) && URL.canParse(text);
}
