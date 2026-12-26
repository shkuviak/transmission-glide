import type { Priority } from './priority';

/** When to stop seeding: as the Daemon's settings say, never, or at a value of its own. */
export type SeedLimit = 'global' | 'never' | number;

/** The settings of one Torrent that take precedence over those of the Daemon. */
export interface TorrentOptions {
	readonly priority: Priority;
	/** Kilobytes per second, or null for no limit of its own. */
	readonly downloadLimit: number | null;
	readonly uploadLimit: number | null;
	/** Whether the Daemon's speed limits apply as well. */
	readonly obeysGlobalLimits: boolean;
	readonly maxPeers: number;
	readonly ratioLimit: SeedLimit;
	/** Minutes without traffic. */
	readonly idleLimit: SeedLimit;
	/** The name of the bandwidth group it belongs to, or empty. */
	readonly group: string;
}

/** What several Torrents have in common. Options that differ are missing. */
export function commonOptions(all: readonly TorrentOptions[]): Partial<TorrentOptions> {
	const [first, ...others] = all;
	if (!first) return {};
	return Object.fromEntries(
		Object.entries(first).filter(([key, value]) =>
			others.every((options) => options[key as keyof TorrentOptions] === value)
		)
	);
}
