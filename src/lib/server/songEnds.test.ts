import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { recordEnd, removeEnd, sessionEnds, type SongEnd } from './songEnds';

const end = (itemId: string, session: string, endedAt: number): SongEnd => ({
	itemId,
	session,
	singer: 'Voh',
	artist: 'ABBA',
	title: 'Waterloo',
	songId: 7,
	outcome: 'sung',
	seconds: 170.5,
	endedAt
});

describe('songEnds', () => {
	let db: Database.Database;
	beforeEach(() => {
		db = new Database(':memory:');
	});
	afterEach(() => db.close());

	test('reads back one session in the order the songs ended', () => {
		recordEnd(db, end('q2', 's1', 2000));
		recordEnd(db, end('q1', 's1', 1000));
		recordEnd(db, end('q3', 's2', 1500));
		expect(sessionEnds(db, 's1').map((row) => row.itemId)).toEqual(['q1', 'q2']);
		expect(sessionEnds(db, 's1')[0]).toEqual(end('q1', 's1', 1000));
	});

	test('an undone skip takes its end back out', () => {
		recordEnd(db, end('q1', 's1', 1000));
		recordEnd(db, end('q2', 's1', 2000));
		removeEnd(db, 'q1');
		expect(sessionEnds(db, 's1').map((row) => row.itemId)).toEqual(['q2']);
	});
});
