<script lang="ts">
	import type { Component, ComponentProps } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import type { CommandId } from '../commands/commands';
	import { getApp } from './app';
	import { Button } from './kit/button';
	import { shortcutText } from './keyboard';

	interface Props {
		command: CommandId;
		icon: Component;
		/** Shown next to the icon; without it, the button is an icon with a tooltip. */
		label?: string;
		variant?: ComponentProps<typeof Button>['variant'];
		class?: ClassValue;
		/** For a Command that switches something on and off. */
		pressed?: boolean;
	}
	let {
		command: id,
		icon: Icon,
		label,
		variant = 'ghost',
		class: className,
		pressed
	}: Props = $props();

	const { commands } = getApp();
	const command = $derived(commands.get(id));
	const shortcut = $derived(command.shortcuts?.[0]);
	const tooltip = $derived(command.title + (shortcut ? ` (${shortcutText(shortcut)})` : ''));
</script>

<Button
	{variant}
	size={label === undefined ? 'icon-lg' : 'lg'}
	class={[
		'[&_svg]:size-5!',
		variant === 'ghost' && 'text-primary hover:text-primary dark:hover:bg-muted',
		className
	]}
	aria-label={label === undefined ? command.title : undefined}
	aria-pressed={pressed}
	title={tooltip}
	disabled={!commands.isEnabled(id)}
	onclick={() => commands.run(id)}
>
	<Icon />
	{label}
</Button>
