<script lang="ts">
	import { fly, fade } from 'svelte/transition';
	import { cubicIn, cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import type { NightStat } from '$lib/types';
	import GlassCard from './GlassCard.svelte';
	import { startRotation, step, staggerMs, isRotating } from './statRotation';

	let { stats }: { stats: NightStat[] } = $props();

	let rotation = $state(startRotation(0));

	// New stats arrive only when a song ends, so starting the rotation over is never noticed.
	$effect(() => {
		const count = stats.length;
		rotation = startRotation(count);
		if (!isRotating(count)) return;
		const timer = setInterval(() => (rotation = step(rotation, count)), staggerMs(count));
		return () => clearInterval(timer);
	});

	// The server runs in UTC: a time is shown in the TV's own clock.
	const shown = (stat: NightStat) =>
		stat.at === undefined ? stat.value : new Date(stat.at).toLocaleTimeString([], { hour: 'numeric' });

	// The old card drops away slowly while the new one settles into its place.
	const leave = (node: Element) =>
		prefersReducedMotion.current ? fade(node, { duration: 600 }) : fly(node, { y: 90, duration: 1200, easing: cubicIn });
	const arrive = (node: Element) =>
		prefersReducedMotion.current
			? fade(node, { duration: 600, delay: 300 })
			: fly(node, { y: -40, duration: 900, delay: 500, easing: cubicOut });
</script>

<div class="tv-stats" style:--slots={rotation.slots.length}>
	{#each rotation.slots as statIndex, slot (slot)}
		{@const stat = stats[statIndex]}
		<div class="slot">
			<!-- The key block is the card's nearest block, so its transitions play when the stat changes. -->
			{#if stat}
				{#key stat.key}
					<div class="card" in:arrive out:leave>
						<GlassCard>
							<span class="label">{stat.label}</span>
							<span class="value">{shown(stat)}</span>
							{#if stat.detail}
								<span class="detail">{stat.detail}</span>
							{/if}
						</GlassCard>
					</div>
				{/key}
			{/if}
		</div>
	{/each}
</div>

<style>
	.tv-stats {
		display: grid;
		grid-template-columns: repeat(var(--slots), minmax(0, 1fr));
		gap: var(--tv-gap);
		width: min(100%, calc(var(--slots) * 30vw));
	}
	/* Leaving and arriving cards share the slot while they pass each other. */
	.slot {
		display: grid;
	}
	/* A grid too, so every card fills its slot and a card with no detail line isn't shorter. */
	.card {
		display: grid;
		grid-area: 1 / 1;
		min-width: 0;
	}
	.label {
		font-size: var(--tv-fs-sm);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--ink-mid);
	}
	.value {
		overflow: hidden;
		font-family: var(--font-display);
		font-weight: var(--font-display-weight);
		font-stretch: var(--font-display-stretch);
		font-size: var(--tv-fs-lg);
		line-height: 1.1;
		color: var(--ink-hi);
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.detail {
		overflow: hidden;
		font-size: var(--tv-fs-sm);
		color: var(--ink-mid);
		white-space: nowrap;
		text-overflow: ellipsis;
	}
</style>
