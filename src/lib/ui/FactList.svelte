<script lang="ts">
	interface Props {
		title: string;
		/** Name and value. Facts without a value are left out. */
		facts: readonly (readonly [name: string, value: string | null])[];
	}
	let { title, facts }: Props = $props();
	const known = $derived(facts.filter((fact): fact is [string, string] => Boolean(fact[1])));
</script>

{#if known.length > 0}
	<section>
		<h3 class="mb-1.5 px-1 text-sm text-muted-foreground">{title}</h3>
		<dl class="divide-y rounded-xl bg-card px-3.5">
			{#each known as [name, value] (name)}
				<div class="flex min-h-10 items-baseline justify-between gap-4 py-2.5">
					<dt class="shrink-0">{name}</dt>
					<dd class="min-w-0 text-right text-muted-foreground tabular-nums wrap-anywhere">
						{value}
					</dd>
				</div>
			{/each}
		</dl>
	</section>
{/if}
