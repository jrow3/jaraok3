import type Database from 'better-sqlite3';
import webpush, { WebPushError } from 'web-push';
import type { QueueItem } from '../types';
import { getSettings } from './settings';
import { dropPushSubscription, loadPushSubscription, vapidKeys } from './pushStore';

// Push services want a way to reach whoever runs the sender.
const CONTACT = 'https://github.com/jrow3/jaraok3';
// Past this the song has likely started, and the buzz would only confuse.
const TTL_SECONDS = 300;
// The phone turned notifications off or its browser dropped the subscription: it never comes back.
const GONE = new Set([404, 410]);

// Buzzes a phone whose song just became next, even with its screen off. The host's
// vibration switch covers this too.
export async function pushNextUp(db: Database.Database, item: QueueItem): Promise<void> {
	if (!item.owner || !getSettings(db).isVibrationOn) return;
	const subscription = loadPushSubscription(db, item.owner);
	if (!subscription) return;
	const { publicKey, privateKey } = vapidKeys(db);
	const payload = JSON.stringify({ title: 'You’re up next', body: `${item.title} · ${item.artist}` });
	try {
		await webpush.sendNotification(subscription, payload, {
			vapidDetails: { subject: CONTACT, publicKey, privateKey },
			TTL: TTL_SECONDS,
			urgency: 'high'
		});
	} catch (error) {
		if (error instanceof WebPushError && GONE.has(error.statusCode)) dropPushSubscription(db, item.owner);
		else console.error('[karaoke] could not send a next-up push:', error);
	}
}
