import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { dropPushSubscription, loadPushSubscription, savePushSubscription, vapidKeys } from './pushStore';

const subscription = { endpoint: 'https://fcm.googleapis.com/fcm/send/a', keys: { p256dh: 'B', auth: 'x' } };

describe('pushStore', () => {
	it('makes the keys once and keeps them, so phones stay subscribed', () => {
		const db = new Database(':memory:');
		const first = vapidKeys(db);
		expect(first.publicKey.length).toBeGreaterThan(40);
		expect(vapidKeys(db)).toEqual(first);
	});
	it('keeps one subscription per phone, replaced by its newest', () => {
		const db = new Database(':memory:');
		savePushSubscription(db, 'phone', subscription);
		savePushSubscription(db, 'phone', { ...subscription, endpoint: 'https://fcm.googleapis.com/fcm/send/b' });
		expect(loadPushSubscription(db, 'phone')?.endpoint).toBe('https://fcm.googleapis.com/fcm/send/b');
		dropPushSubscription(db, 'phone');
		expect(loadPushSubscription(db, 'phone')).toBeNull();
	});
});
