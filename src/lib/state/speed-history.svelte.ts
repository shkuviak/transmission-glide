import type { Torrent } from '../domain/torrent';

const SAMPLES = 60;

export interface SpeedSample {
	readonly download: number;
	readonly upload: number;
}

/** Total speeds over the last polls, oldest first. */
export class SpeedHistory {
	samples = $state.raw<readonly SpeedSample[]>([]);

	record(torrents: readonly Torrent[]): void {
		const sample = {
			download: torrents.reduce((sum, torrent) => sum + torrent.downloadSpeed, 0),
			upload: torrents.reduce((sum, torrent) => sum + torrent.uploadSpeed, 0)
		};
		this.samples = [...this.samples, sample].slice(-SAMPLES);
	}

	get latest(): SpeedSample {
		return this.samples.at(-1) ?? { download: 0, upload: 0 };
	}
}
