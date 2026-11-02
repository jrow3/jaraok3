import type Database from 'better-sqlite3';
import webpush, { type PushSubscription } from 'web-push';

export interface VapidKeys {
	publicKey: string;
	privateKey: string;
}

function ensure(db: Database.Database): void {
	db.exec(`
		CREATE TABLE IF NOT EXISTS push_subscription (owner TEXT PRIMARY KEY, subscription TEXT NOT NULL);
		CREATE TABLE IF NOT EXISTS push_vapid (id INTEGER PRIMARY KEY CHECK (id = 1), public_key TEXT NOT NULL, private_key TEXT NOT NULL);
	`);
}

// Made on first use and kept, so a self-hosted install needs no setup. New keys would
// orphan every phone's subscription, so they are never replaced.
export function vapidKeys(db: Database.Database): VapidKeys {
	ensure(db);
	const row = db.prepare('SELECT public_key, private_key FROM push_vapid WHERE id = 1').get() as
		| { public_key: string; private_key: string }
		| undefined;
	if (row) return { publicKey: row.public_key, privateKey: row.private_key };
	const keys = webpush.generateVAPIDKeys();
	db.prepare('INSERT OR IGNORE INTO push_vapid (id, public_key, private_key) VALUES (1, ?, ?)').run(keys.publicKey, keys.privateKey);
	return vapidKeys(db);
}

export function savePushSubscription(db: Database.Database, owner: string, subscription: PushSubscription): void {
	ensure(db);
	db.prepare(
		'INSERT INTO push_subscription (owner, subscription) VALUES (?, ?) ON CONFLICT(owner) DO UPDATE SET subscription = excluded.subscription'
	).run(owner, JSON.stringify(subscription));
}

export function loadPushSubscription(db: Database.Database, owner: string): PushSubscription | null {
	ensure(db);
	const row = db.prepare('SELECT subscription FROM push_subscription WHERE owner = ?').get(owner) as
		| { subscription: string }
		| undefined;
	return row ? (JSON.parse(row.subscription) as PushSubscription) : null;
}

export function dropPushSubscription(db: Database.Database, owner: string): void {
	ensure(db);
	db.prepare('DELETE FROM push_subscription WHERE owner = ?').run(owner);
}
