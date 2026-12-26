/** What the Overview shows about a Torrent beyond what the list already knows. */
export interface TorrentFacts {
	/** Bytes of all files, including those not chosen for download. */
	readonly totalSize: number;
	/** Bytes received over the Torrent's lifetime, which can exceed its size. */
	readonly downloadedEver: number;
	readonly uploadedEver: number;
	/** Bytes that arrived damaged and were thrown away. */
	readonly corruptEver: number;
	/** Share of the wanted data that we or our peers have, 0 to 1. */
	readonly availability: number;
	readonly connectedPeers: number;
	readonly pieceCount: number;
	readonly pieceSize: number;
	readonly isPrivate: boolean;
	readonly comment: string;
	readonly creator: string;
	readonly createdAt: Date | null;
	readonly completedAt: Date | null;
	readonly lastActiveAt: Date | null;
}
