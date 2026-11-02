/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

// Only here to show the "you're up next" buzz while the phone's screen is off. It caches
// nothing: the party is live, and a stale page would only mislead.
import { NEXT_VIBRATION_MS } from '$lib/features/guest/nextAlert';

const worker = self as unknown as ServiceWorkerGlobalScope;

worker.addEventListener('push', (event) => {
	const { title, body } = (event.data?.json() ?? {}) as { title?: string; body?: string };
	event.waitUntil(
		worker.registration.showNotification(title ?? 'You’re up next', {
			body,
			// One at a time: a newer buzz replaces an older one, and still vibrates.
			tag: 'next-up',
			renotify: true,
			vibrate: NEXT_VIBRATION_MS
			// TypeScript's DOM types leave out vibrate and renotify, which phones do honor.
		} as NotificationOptions)
	);
});

worker.addEventListener('notificationclick', (event) => {
	event.notification.close();
	event.waitUntil(
		worker.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
			const open = windows.find((client) => new URL(client.url).pathname === '/');
			return open ? open.focus() : worker.clients.openWindow('/');
		})
	);
});
