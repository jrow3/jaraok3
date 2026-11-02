<script lang="ts">
	import { page } from '$app/state';
	import SectionHeader from '$lib/components/ui/SectionHeader.svelte';
	import Sheet from '$lib/components/ui/Sheet.svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import type { Party } from '$lib/party.svelte';
	import PhoneThemeCards from '$lib/themes/PhoneThemeCards.svelte';
	import YourSoundCard from '../singer-sound/YourSoundCard.svelte';
	import type { NextAlert } from './nextAlert.svelte';

	let { party, nextAlert }: { party: Party; nextAlert: NextAlert } = $props();
</script>

<Sheet title="Settings" icon="sliders">
	{#if nextAlert.isSwitchShown}
		<section>
			<div class="row">
				<span>Buzz me when I’m next</span>
				<Switch checked={nextAlert.isOn} onchange={nextAlert.setOn} label="Buzz me when I’m next" />
			</div>
			{#if nextAlert.isPageOnly}
				<p class="hint">Only while this page is open. Open the party’s https address to get buzzed with your screen off.</p>
			{/if}
		</section>
	{:else if nextAlert.needsHomeScreen}
		<section>
			<p class="hint">To get buzzed when you’re next, tap Share, then Add to Home Screen, and open the party from there.</p>
		</section>
	{/if}
	<section>
		<SectionHeader label="Theme for this phone" />
		<PhoneThemeCards />
	</section>
	{#if page.data.features.isMixerOn}
		<section>
			<SectionHeader label="Your sound" />
			<YourSoundCard {party} />
		</section>
	{/if}
</Sheet>

<style>
	section + section {
		margin-top: var(--sp-5);
		padding-top: var(--sp-4);
		border-top: 1px solid var(--line-soft);
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-3);
		min-height: var(--tap);
		font-size: var(--fs-sm);
		color: var(--ink-hi);
	}
	.hint {
		margin: 0;
		font-size: var(--fs-xs);
		color: var(--ink-mid);
	}
</style>
