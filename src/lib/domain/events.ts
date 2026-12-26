import { isComplete, type Torrent, type TorrentId } from './torrent';

/** Something that happened to a Torrent and that the user may want to hear about. */
export interface TorrentEvent {
	readonly kind: 'completed' | 'failed';
	readonly torrent: Torrent;
}

/** What happened between two moments. Torrents that are new say nothing. */
export function eventsBetween(
	before: ReadonlyMap<TorrentId, Torrent>,
	after: readonly Torrent[]
): TorrentEvent[] {
	const events: TorrentEvent[] = [];
	for (const torrent of after) {
		const old = before.get(torrent.id);
		if (!old || old === torrent) continue;
		// Verifying files also takes a Torrent to 100%, but nothing was downloaded then.
		if (old.state === 'downloading' && !isComplete(old) && isComplete(torrent)) {
			events.push({ kind: 'completed', torrent });
		}
		if (old.error === null && torrent.error !== null) events.push({ kind: 'failed', torrent });
	}
	return events;
}

/** One sentence for each kind of event, however many Torrents it happened to. */
export function describeEvents(events: readonly TorrentEvent[]): string[] {
	const of = (kind: TorrentEvent['kind']) =>
		events.filter((event) => event.kind === kind).map((event) => event.torrent);
	const sentence = (torrents: readonly Torrent[], one: string, many: string) => {
		const [first] = torrents;
		if (!first) return [];
		return [torrents.length === 1 ? `“${first.name}” ${one}` : `${torrents.length} ${many}`];
	};
	const failed = of('failed');
	return [
		...sentence(of('completed'), 'is complete', 'torrents are complete'),
		...sentence(failed, `has an error: ${failed[0]?.error}`, 'torrents have an error')
	];
}
