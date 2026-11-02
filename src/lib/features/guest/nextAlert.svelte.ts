import type { Party } from '$lib/party.svelte';
import { toast } from '$lib/toast.svelte';
import type { MySong } from './mySongs';
import { checkNext, NEXT_VIBRATION_MS } from './nextAlert';
import { fetchPartySettings } from './partySettings';
import { canPush, currentPushSubscription, subscribeToPush, unsubscribeFromPush } from './pushSubscription';

const PHONE_SWITCH_KEY = 'karaoke:vibrate';
const PUSH_BLOCKED = 'Notifications are off for this site. Allow them in your browser settings to get buzzed.';
const COULD_NOT_SWITCH = 'Couldn’t change the buzz. Check your connection and try again.';

export type NextAlert = ReturnType<typeof createNextAlert>;

const isAppleMobile = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isHomeScreenApp = () => matchMedia('(display-mode: standalone)').matches;

// The buzz needs both switches on: the host's, for the whole party, and this phone's own.
// Where the browser allows push, the server buzzes the phone, even with its screen off.
// Elsewhere the open page vibrates, which stops once the screen goes off.
export function createNextAlert(party: Party) {
	let canVibrate = $state(false);
	let hasPush = $state(false);
	let isHostOn = $state(false);
	let isPhoneOn = $state(true);
	let isPushOn = $state(false);
	let isAppleWithoutPush = $state(false);
	let buzzedIds: ReadonlySet<string> | undefined;

	// The server may have lost the phone's subscription (a new database); sending it on
	// every connect costs nothing.
	$effect(() => {
		if (!party.connected || !isPushOn) return;
		void currentPushSubscription().then((subscription) => {
			if (subscription) party.push('push:subscribe', subscription.toJSON()).catch(() => {});
		});
	});

	async function readHostSwitch() {
		isHostOn = (await fetchPartySettings()).isVibrationOn;
	}

	async function load() {
		// iPhone Safari has no vibration API, and push only once the page is on the Home Screen.
		canVibrate = 'vibrate' in navigator;
		hasPush = canPush();
		isAppleWithoutPush = !hasPush && isSecureContext && isAppleMobile() && !isHomeScreenApp();
		isPhoneOn = localStorage.getItem(PHONE_SWITCH_KEY) !== 'off';
		isPushOn = (await currentPushSubscription()) !== null;
		await readHostSwitch();
	}

	async function check(songs: MySong[]) {
		const result = checkNext(buzzedIds, songs);
		buzzedIds = result.buzzedIds;
		// The server's push buzzes this phone itself; vibrating too would buzz it twice.
		if (!result.shouldBuzz || isPushOn || !canVibrate || !isPhoneOn) return;
		// Asked again now: the host may have switched it off since this page opened.
		await readHostSwitch();
		if (isHostOn) navigator.vibrate(NEXT_VIBRATION_MS);
	}

	async function setPush(isOn: boolean) {
		try {
			if (!isOn) {
				await unsubscribeFromPush(party);
				isPushOn = false;
			} else if (await subscribeToPush(party)) {
				isPushOn = true;
			} else {
				toast(PUSH_BLOCKED, { kind: 'err' });
			}
		} catch {
			toast(COULD_NOT_SWITCH, { kind: 'err' });
		}
	}

	function setOn(isOn: boolean) {
		if (hasPush) return void setPush(isOn);
		isPhoneOn = isOn;
		localStorage.setItem(PHONE_SWITCH_KEY, isOn ? 'on' : 'off');
	}

	return {
		get isSwitchShown() {
			return isHostOn && (hasPush || canVibrate);
		},
		get isOn() {
			return hasPush ? isPushOn : isPhoneOn;
		},
		/** Only the open page can buzz this phone, so the screen must stay on. */
		get isPageOnly() {
			return !hasPush;
		},
		/** An iPhone that could be buzzed once the page is added to its Home Screen. */
		get needsHomeScreen() {
			return isHostOn && isAppleWithoutPush;
		},
		load,
		check,
		setOn
	};
}
