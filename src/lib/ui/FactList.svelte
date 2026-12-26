<script lang="ts">
	import Copy from '@lucide/svelte/icons/copy';
	import type { CommandId } from '../commands/commands';
	import CommandButton from './CommandButton.svelte';

	type Fact<Value> = readonly [name: string, value: Value, copyCommand?: CommandId];

	interface Props {
		title: string;
		/** Facts without a value are left out. Those with a Command get a button to copy them. */
		facts: readonly Fact<string | null>[];
	}
	let { title, facts }: Props = $props();
	const known = $derived(facts.filter((fact): fact is Fact<string> => Boolean(fact[1])));
</script>

{#if known.length > 0}
	<section>
		<h3 class="mb-1.5 px-1 text-sm text-muted-foreground">{title}</h3>
		<dl class="divide-y rounded-xl bg-card px-3.5">
			{#each known as [name, value, copyCommand] (name)}
				<div class="flex min-h-10 items-baseline justify-between gap-4 py-2.5">
					<dt class="shrink-0">{name}</dt>
					<dd class="min-w-0 text-right text-muted-foreground tabular-nums wrap-anywhere">
						{value}
						{#if copyCommand}
							<CommandButton
								command={copyCommand}
								icon={Copy}
								class="-my-3 -mr-2 align-middle [&_svg]:size-4!"
							/>
						{/if}
					</dd>
				</div>
			{/each}
		</dl>
	</section>
{/if}
