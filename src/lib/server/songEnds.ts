import type Database from 'better-sqlite3';
import type { SongOutcome } from '../types';

export interface SongEnd {
	itemId: string;
	session: string;
	singer: string;
	artist: string;
	title: string;
	songId: number | null;
	outcome: SongOutcome;
	/** How far into the song it ended, from the TV's progress; null when the TV never said. */
	seconds: number | null;
	endedAt: number;
}

function ensure(db: Database.Database): void {
	db.prepare(
		`CREATE TABLE IF NOT EXISTS song_ends (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			item_id TEXT NOT NULL,
			session TEXT NOT NULL,
			singer TEXT NOT NULL,
			artist TEXT NOT NULL,
			title TEXT NOT NULL,
			song_id INTEGER,
			outcome TEXT NOT NULL,
			seconds REAL,
			ended_at INTEGER NOT NULL
		)`
	).run();
}

// Logs one song leaving the stage, so the night's stats count songs sung, not songs added.
export function recordEnd(db: Database.Database, end: SongEnd): void {
	ensure(db);
	db.prepare(
		`INSERT INTO song_ends (item_id, session, singer, artist, title, song_id, outcome, seconds, ended_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
	).run(end.itemId, end.session, end.singer, end.artist, end.title, end.songId, end.outcome, end.seconds, end.endedAt);
}

// The host's Undo on a skip puts the song back on stage, so its end never happened.
export function removeEnd(db: Database.Database, itemId: string): void {
	ensure(db);
	db.prepare('DELETE FROM song_ends WHERE item_id = ?').run(itemId);
}

export function sessionEnds(db: Database.Database, session: string): SongEnd[] {
	ensure(db);
	return db
		.prepare(
			`SELECT item_id AS itemId, session, singer, artist, title, song_id AS songId, outcome, seconds,
			        ended_at AS endedAt
			 FROM song_ends WHERE session = ? ORDER BY ended_at, id`
		)
		.all(session) as SongEnd[];
}
