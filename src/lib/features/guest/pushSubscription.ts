import type { Party } from '$lib/party.svelte';

// Push needs a secure page (https or localhost) and, on an iPhone, the page added to the
// Home Screen; without them the browser hides these APIs.
export const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const pushManager = async () => (await navigator.serviceWorker.ready).pushManager;

// The server's key arrives base64url-encoded; Safari only takes it as bytes.
function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
	const base64 = base64url.replaceAll('-', '+').replaceAll('_', '/');
	return Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')), (char) => char.charCodeAt(0));
}

export async function currentPushSubscription(): Promise<PushSubscription | null> {
	if (!canPush() || Notification.permission !== 'granted') return null;
	return (await pushManager()).getSubscription();
}

/** Resolves false when the person turns notifications down. */
export async function subscribeToPush(party: Party): Promise<boolean> {
	if ((await Notification.requestPermission()) !== 'granted') return false;
	const manager = await pushManager();
	const subscription =
		(await manager.getSubscription()) ??
		(await manager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(await party.push<string>('push:key')) }));
	await party.push('push:subscribe', subscription.toJSON());
	return true;
}

export async function unsubscribeFromPush(party: Party): Promise<void> {
	await (await pushManager()).getSubscription().then((subscription) => subscription?.unsubscribe());
	await party.push('push:unsubscribe');
}
