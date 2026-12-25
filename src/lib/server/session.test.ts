import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { recordPlay } from './playlog';
import { createSessions } from './session';

const HOUR = 3_600_000;
const NOW = 1_800_000_000_000;

describe('sessions', () => {
	let db: Database.Database;
	beforeEach(() => {
		db = new Database(':memory:');
	});
	afterEach(() => db.close());

	const logged = (session: string, at: number) =>
		recordPlay(db, { artist: 'A', title: 'T', singer: 'Voh', session }, at);

	test('a restart in the middle of a party keeps that party', () => {
		logged('s-party', NOW - 2 * HOUR);
		expect(createSessions(() => db).current(NOW)).toBe('s-party');
	});

	test('a restart after the gap starts a new party', () => {
		logged('s-old', NOW - 7 * HOUR);
		expect(createSessions(() => db).current(NOW)).toBe(`s${NOW}`);
	});

	test('a first ever add starts a party', () => {
		expect(createSessions(() => db).current(NOW)).toBe(`s${NOW}`);
	});

	test('activity keeps the party going; a long quiet ends it', () => {
		const sessions = createSessions(() => db);
		const first = sessions.current(NOW);
		expect(sessions.current(NOW + 5 * HOUR)).toBe(first);
		expect(sessions.current(NOW + 10 * HOUR)).toBe(first);
		expect(sessions.current(NOW + 17 * HOUR)).not.toBe(first);
	});

	test('peek names the running party without keeping it alive', () => {
		logged('s-party', NOW - 2 * HOUR);
		const sessions = createSessions(() => db);
		expect(sessions.peek(NOW)).toBe('s-party');
		expect(sessions.peek(NOW + 5 * HOUR)).toBeNull();
	});

	test('the running party ends a gap after its last activity, then there is none', () => {
		logged('s-party', NOW - 2 * HOUR);
		const sessions = createSessions(() => db);
		const endsAt = sessions.endsAt(NOW)!;
		expect(endsAt).toBeGreaterThan(NOW + 3 * HOUR);
		expect(sessions.peek(endsAt)).toBeNull();
		expect(sessions.endsAt(endsAt)).toBeNull();
	});
});
