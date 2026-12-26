<script lang="ts">
	import type { DaemonSettings, Encryption } from '../../domain/settings';
	import { getApp } from '../app';
	import { Button } from '../kit/button';
	import { plural } from '../names';
	import ChoiceRow from './ChoiceRow.svelte';
	import NumberRow from './NumberRow.svelte';
	import SettingsGroup from './SettingsGroup.svelte';
	import SwitchRow from './SwitchRow.svelte';
	import TextRow from './TextRow.svelte';

	let { values }: { values: DaemonSettings } = $props();
	const { daemon, notices, settings } = getApp();

	const ENCRYPTION: Record<Encryption, string> = {
		required: 'Required',
		preferred: 'Preferred',
		tolerated: 'Only if asked'
	};

	type PortTest = 'untested' | 'testing' | 'open' | 'closed' | 'failed';
	const PORT_TEST: Record<PortTest, string> = {
		untested: 'Not tested',
		testing: 'Testing…',
		open: 'Open to other peers',
		closed: 'Closed to other peers',
		failed: 'The test did not work'
	};
	let portTest = $state<PortTest>('untested');
	let isUpdating = $state(false);

	async function testPort() {
		portTest = 'testing';
		try {
			portTest = (await daemon.isPortOpen()) ? 'open' : 'closed';
		} catch {
			portTest = 'failed';
		}
	}

	async function updateBlocklist() {
		isUpdating = true;
		await notices.guard('Updating the blocklist', async () => {
			notices.info(`The blocklist has ${plural(await daemon.updateBlocklist(), 'rule')}`);
		});
		isUpdating = false;
	}

	function changePort(change: Partial<DaemonSettings>) {
		portTest = 'untested';
		void settings.change(change);
	}
</script>

<SettingsGroup
	title="Port"
	note="The test asks portcheck.transmissionbt.com to connect to the daemon."
>
	<NumberRow
		label="Port for incoming peers"
		min={1}
		max={65535}
		value={values.port}
		onchange={(port) => changePort({ port })}
	/>
	<SwitchRow
		label="Pick a random port at every start"
		checked={values.usesRandomPort}
		onchange={(usesRandomPort) => settings.change({ usesRandomPort })}
	/>
	<SwitchRow
		label="Ask the router to forward the port"
		note="Uses UPnP or NAT-PMP"
		checked={values.forwardsPort}
		onchange={(forwardsPort) => changePort({ forwardsPort })}
	/>
	<div class="flex min-h-11 items-center justify-between gap-4 py-1.5">
		<span
			role="status"
			class={portTest === 'open'
				? 'text-success'
				: portTest === 'closed' || portTest === 'failed'
					? 'text-destructive'
					: 'text-muted-foreground'}
		>
			{PORT_TEST[portTest]}
		</span>
		<Button variant="secondary" disabled={portTest === 'testing'} onclick={testPort}>
			Test port
		</Button>
	</div>
</SettingsGroup>

<SettingsGroup title="Peers">
	<NumberRow
		label="Most peers in total"
		min={1}
		max={65535}
		value={values.maxPeers}
		onchange={(maxPeers) => settings.change({ maxPeers })}
	/>
	<NumberRow
		label="Most peers for one torrent"
		min={1}
		max={65535}
		value={values.maxPeersPerTorrent}
		onchange={(maxPeersPerTorrent) => settings.change({ maxPeersPerTorrent })}
	/>
	<ChoiceRow
		label="Encryption"
		choices={ENCRYPTION}
		value={values.encryption}
		onchange={(encryption) => settings.change({ encryption })}
	/>
</SettingsGroup>

<SettingsGroup title="Finding peers" note="Private torrents use their trackers only.">
	<SwitchRow
		label="Distributed hash table (DHT)"
		checked={values.usesDht}
		onchange={(usesDht) => settings.change({ usesDht })}
	/>
	<SwitchRow
		label="Peer exchange (PEX)"
		checked={values.usesPex}
		onchange={(usesPex) => settings.change({ usesPex })}
	/>
	<SwitchRow
		label="Local network (LPD)"
		checked={values.usesLpd}
		onchange={(usesLpd) => settings.change({ usesLpd })}
	/>
	<SwitchRow
		label="µTP connections"
		note="Give way to other traffic on your network"
		checked={values.usesUtp}
		onchange={(usesUtp) => settings.change({ usesUtp })}
	/>
</SettingsGroup>

<SettingsGroup title="Blocklist">
	<SwitchRow
		label="Block the addresses on a list"
		checked={values.usesBlocklist}
		onchange={(usesBlocklist) => settings.change({ usesBlocklist })}
	/>
	{#if values.usesBlocklist}
		<TextRow
			label="Address of the list"
			value={values.blocklistUrl}
			pattern={{ source: 'https?://.+', hint: 'A web address' }}
			onchange={(blocklistUrl) => settings.change({ blocklistUrl })}
		/>
		<div class="flex justify-end py-2">
			<Button variant="secondary" disabled={isUpdating} onclick={updateBlocklist}>
				{isUpdating ? 'Updating…' : 'Update now'}
			</Button>
		</div>
	{/if}
</SettingsGroup>
