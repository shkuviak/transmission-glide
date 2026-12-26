import ArrowDownUp from '@lucide/svelte/icons/arrow-down-up';
import ChartColumn from '@lucide/svelte/icons/chart-column';
import FolderDown from '@lucide/svelte/icons/folder-down';
import Gauge from '@lucide/svelte/icons/gauge';
import Layers from '@lucide/svelte/icons/layers';
import MonitorSmartphone from '@lucide/svelte/icons/monitor-smartphone';
import Network from '@lucide/svelte/icons/network';
import Wrench from '@lucide/svelte/icons/wrench';

export const SETTINGS_SECTIONS = [
	'downloads',
	'speed',
	'queue',
	'network',
	'groups',
	'advanced',
	'browser',
	'statistics'
] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

export const SECTIONS: Record<SettingsSection, { name: string; icon: typeof Gauge }> = {
	downloads: { name: 'Downloads', icon: FolderDown },
	speed: { name: 'Speed', icon: Gauge },
	queue: { name: 'Queue and seeding', icon: ArrowDownUp },
	network: { name: 'Network', icon: Network },
	groups: { name: 'Bandwidth groups', icon: Layers },
	advanced: { name: 'Advanced', icon: Wrench },
	browser: { name: 'This browser', icon: MonitorSmartphone },
	statistics: { name: 'Statistics', icon: ChartColumn }
};

/** Null for an address that does not exist, which shows the overview. */
export function toSection(text: string | undefined): SettingsSection | null {
	return SETTINGS_SECTIONS.find((section) => section === text) ?? null;
}
