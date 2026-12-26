export interface Peer {
	readonly address: string;
	readonly port: number;
	readonly client: string;
	/** Share of the Torrent this peer has, 0 to 1. */
	readonly progress: number;
	/** Bytes per second we receive from this peer. */
	readonly downloadSpeed: number;
	/** Bytes per second we send to this peer. */
	readonly uploadSpeed: number;
	readonly isEncrypted: boolean;
}

/** Busiest first. The address keeps the order steady among idle peers. */
export function sortPeers(peers: readonly Peer[]): Peer[] {
	const speed = (peer: Peer) => peer.downloadSpeed + peer.uploadSpeed;
	return [...peers].sort((a, b) => speed(b) - speed(a) || a.address.localeCompare(b.address));
}
