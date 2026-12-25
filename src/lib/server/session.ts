import type Database from 'better-sqlite3';
import { latestPlay } from './playlog';

// A party ends after a quiet gap this long, which delimits parties on a server left running.
const SESSION_GAP_MS = 6 * 60 * 60 * 1000;

// Picks up the last logged party on first use, so a restart mid-party doesn't split it in two.
export function createSessions(getDb: () => Database.Database) {
	let session: string | null = null;
	let lastActivityAt = 0;

	function seed(): void {
		if (session !== null) return;
		const latest = latestPlay(getDb());
		session = latest?.session ?? '';
		lastActivityAt = latest?.addedAt ?? 0;
	}

	return {
		/** The party a song added or ended now belongs to; starts a new one after the gap. */
		current(now: number = Date.now()): string {
			seed();
			if (!session || now - lastActivityAt > SESSION_GAP_MS) session = `s${now}`;
			lastActivityAt = now;
			return session;
		},
		/** The running party, or null once the gap has passed; doesn't count as activity. */
		peek(now: number = Date.now()): string | null {
			seed();
			if (!session || now - lastActivityAt > SESSION_GAP_MS) return null;
			return session;
		},
		/** When the running party ends if nothing else happens; null when none is running. */
		endsAt(now: number = Date.now()): number | null {
			return this.peek(now) === null ? null : lastActivityAt + SESSION_GAP_MS + 1;
		}
	};
}
