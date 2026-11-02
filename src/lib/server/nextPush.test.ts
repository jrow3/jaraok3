import { beforeEach, describe, expect, it, vi } from 'vitest';
import Database from 'better-sqlite3';
import webpush, { WebPushError } from 'web-push';
import type { QueueItem } from '../types';
import { pushNextUp } from './nextPush';
import { loadPushSubscription, savePushSubscription } from './pushStore';
import { setSettings } from './settings';

const song = { id: 's1', artist: 'ABBA', title: 'Waterloo', singer: 'Jo', source: 'local', owner: 'phone' } as QueueItem;
const subscription = { endpoint: 'https://fcm.googleapis.com/fcm/send/a', keys: { p256dh: 'B', auth: 'x' } };

describe('pushNextUp', () => {
	let db: Database.Database;
	beforeEach(() => {
		db = new Database(':memory:');
		savePushSubscription(db, 'phone', subscription);
		vi.restoreAllMocks();
	});

	it('buzzes the singer’s phone with the song that is next', async () => {
		const send = vi.spyOn(webpush, 'sendNotification').mockResolvedValue({ statusCode: 201, body: '', headers: {} });
		await pushNextUp(db, song);
		expect(send).toHaveBeenCalledOnce();
		const [to, payload] = send.mock.calls[0];
		expect(to).toEqual(subscription);
		expect(JSON.parse(payload as string)).toEqual({ title: 'You’re up next', body: 'Waterloo · ABBA' });
	});

	it('stays quiet when the host has turned the buzz off for the party', async () => {
		setSettings(db, { isVibrationOn: false });
		const send = vi.spyOn(webpush, 'sendNotification');
		await pushNextUp(db, song);
		expect(send).not.toHaveBeenCalled();
	});

	it('stays quiet for a phone that never signed up', async () => {
		const send = vi.spyOn(webpush, 'sendNotification');
		await pushNextUp(db, { ...song, owner: 'other' });
		expect(send).not.toHaveBeenCalled();
	});

	it('forgets a phone whose push service says it is gone', async () => {
		vi.spyOn(webpush, 'sendNotification').mockRejectedValue(new WebPushError('gone', 410, {}, '', subscription.endpoint));
		await pushNextUp(db, song);
		expect(loadPushSubscription(db, 'phone')).toBeNull();
	});

	it('keeps the phone after a passing failure', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.spyOn(webpush, 'sendNotification').mockRejectedValue(new WebPushError('busy', 503, {}, '', subscription.endpoint));
		await pushNextUp(db, song);
		expect(loadPushSubscription(db, 'phone')).not.toBeNull();
	});
});
