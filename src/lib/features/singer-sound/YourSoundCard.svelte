<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import type { Party } from '$lib/party.svelte';
	import { STARTING_POINTS, currentStartingPoint } from '../mixer/singerSound';
	import { createSingerSoundClient } from './singerSoundClient.svelte';
	import { echoAmount, reverbAmount, withEcho, withReverb } from './simpleSound';
	import { soundStatus, type SoundStatus } from './soundStatus';

	let { party }: { party: Party } = $props();

	const STATUS_TEXT: Record<SoundStatus, string> = {
		live: 'You’re on, changes play live',
		saved: 'Used for your songs',
		reset: 'The host reset your sound for this song'
	};

	// The guest page's party connection lives as long as the page; it is never swapped.
	const client = createSingerSoundClient(untrack(() => party));
	onMount(() => {
		client.open();
		return client.close;
	});

	const status = $derived(soundStatus(party.state, party.ownerTag, client.stage));
	const isLocked = $derived(status === 'reset');

	const amountOf = (event: Event) => Number((event.currentTarget as HTMLInputElement).value);
</script>

<p class="status" role="status">{STATUS_TEXT[status]}</p>
{#if client.values}
	{@const values = client.values}
	{@const chosen = currentStartingPoint(values)}
	<div class={['controls', isLocked && 'locked']} inert={isLocked}>
		<div class="presets" role="radiogroup" aria-label="Starting point">
			{#each STARTING_POINTS as point (point.id)}
				<button
					type="button"
					class="preset"
					role="radio"
					aria-checked={chosen === point.id}
					onclick={() => client.choose(point.id)}
				>
					<span class="name">{point.name}</span>
					<span class="blurb">{point.blurb}</span>
				</button>
			{/each}
		</div>
		<label class="slider">
			<span>Echo</span>
			<input
				type="range"
				min="0"
				max="100"
				value={echoAmount(values)}
				oninput={(event) => client.set('echoLevel', withEcho(amountOf(event)).echoLevel)}
			/>
		</label>
		<label class="slider">
			<span>Reverb</span>
			<input
				type="range"
				min="0"
				max="100"
				value={reverbAmount(values)}
				oninput={(event) => {
					const next = withReverb(values, amountOf(event));
					client.set('reverbTail', next.reverbTail);
					client.set('reverbEarly', next.reverbEarly);
				}}
			/>
		</label>
	</div>
	<div class="reset">
		<Button variant="ghost" size="sm" onclick={client.reset}>Reset</Button>
	</div>
{/if}

<style>
	.status {
		margin: 0 0 var(--sp-3);
		font-size: var(--fs-sm);
		color: var(--ink-hi);
	}
	.controls {
		display: flex;
		flex-direction: column;
		gap: var(--sp-4);
		transition: opacity var(--t-base) var(--ease);
	}
	.locked {
		opacity: 0.4;
	}
	.presets {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--sp-2);
	}
	.preset {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-height: var(--tap);
		padding: var(--sp-2) var(--sp-3);
		text-align: left;
		color: var(--ink-hi);
		background: var(--s2);
		border: 1px solid var(--line);
		border-radius: var(--r-lg);
		cursor: pointer;
	}
	.preset[aria-checked='true'] {
		border-color: var(--accent);
		box-shadow: inset 0 0 0 1px var(--accent);
	}
	.name {
		font-weight: 700;
	}
	.blurb {
		font-size: var(--fs-xs);
		color: var(--ink-mid);
	}
	.slider {
		display: grid;
		grid-template-columns: 4.5rem 1fr;
		align-items: center;
		gap: var(--sp-3);
		min-height: var(--tap);
		font-size: var(--fs-sm);
		font-weight: 700;
	}
	.slider input {
		width: 100%;
		accent-color: var(--accent);
	}
	.reset {
		display: flex;
		justify-content: flex-end;
		margin-top: var(--sp-3);
	}
</style>
