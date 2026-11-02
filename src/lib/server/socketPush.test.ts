import { describe, test, expect, beforeAll, afterAll, vi } from 'vitest';
import { createServer, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import webpush from 'web-push';
import { io as connect, type Socket } from 'socket.io-client';
import type { Server } from 'socket.io';
import { attachSocket } from './socket';
import { ownerTagFor } from './permissions';
import { loadPushSubscription } from './pushStore';

const GUEST_ID = 'guest-phone-push-0123456789';
const subscription = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'BKey', auth: 'secret' } };
const song = (title: string) => ({ source: 'local', songId: 1, artist: 'Abba', title, singer: 'Priya' });

let dir: string;
let http: HttpServer;
let io: Server;
let guest: Socket;
let other: Socket;

beforeAll(async () => {
	dir = mkdtempSync(join(tmpdir(), 'karaoke-push-'));
	process.env.DB_PATH = join(dir, 'index.db');
	process.env.ADMIN_PIN = '';
	new Database(process.env.DB_PATH).close();
	http = createServer();
	io = attachSocket(http);
	await new Promise<void>((resolve) => http.listen(0, resolve));
	const url = `http://localhost:${(http.address() as AddressInfo).port}`;
	const options = { path: '/ws', transports: ['websocket'], query: { role: 'guest' } };
	guest = connect(url, { ...options, auth: { clientId: GUEST_ID } });
	other = connect(url, { ...options, auth: { clientId: 'another-phone-0123456789' } });
	await Promise.all([guest, other].map((client) => new Promise((resolve) => client.on('hello', resolve))));
});

afterAll(() => {
	guest.close();
	other.close();
	io.close();
	// The server keeps its database open for the life of the process, and Windows won't
	// delete an open file, so the folder is left in the temp directory.
});

describe('push sign-up', () => {
	test('hands out the server’s public key', async () => {
		const answer = await guest.emitWithAck('push:key', null);
		expect(answer.ok).toBe(true);
		expect(answer.data.length).toBeGreaterThan(40);
	});

	test('refuses an endpoint that is not a browser push service', async () => {
		const answer = await guest.emitWithAck('push:subscribe', { ...subscription, endpoint: 'https://192.168.1.5/x' });
		expect(answer).toEqual({ ok: false, error: 'invalid' });
	});

	test('stores the subscription under the phone that sent it', async () => {
		expect(await guest.emitWithAck('push:subscribe', subscription)).toEqual({ ok: true, data: undefined });
		const db = new Database(process.env.DB_PATH!, { readonly: true });
		expect(loadPushSubscription(db, ownerTagFor(GUEST_ID))).toEqual(subscription);
		db.close();
	});

	test('buzzes the phone when its song becomes next', async () => {
		const send = vi.spyOn(webpush, 'sendNotification').mockResolvedValue({ statusCode: 201, body: '', headers: {} });
		await other.emitWithAck('queue:add', song('On stage'));
		await guest.emitWithAck('queue:add', song('Waterloo'));
		await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());
		expect(send.mock.calls[0][0]).toEqual(subscription);
		send.mockRestore();
	});
});
