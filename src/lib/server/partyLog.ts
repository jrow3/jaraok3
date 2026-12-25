import type { QueueItem, PartyHooks } from './party';
import { recordPlay } from './playlog';
import { recordEnd, removeEnd } from './songEnds';
import { createSessions } from './session';
import { nightStats } from './stats/nightStats';
import { getDb } from './db';

// Play-log: every add for the recommender, and every song's end for the night's stats.
// A new session starts after a long gap (delimits parties on a long-running server).
const sessions = createSessions(getDb);

// Logging must never disrupt playback.
function logging(label: string, write: () => void): void {
	try {
		write();
	} catch (error) {
		console.error(`[karaoke] could not record ${label}:`, error);
	}
}

export function logAdd(item: Pick<QueueItem, 'songId' | 'artist' | 'title' | 'singer'>): void {
	logging('a play', () =>
		recordPlay(getDb(), {
			songId: item.songId ?? null,
			artist: item.artist,
			title: item.title,
			singer: item.singer,
			session: sessions.current()
		})
	);
}

export const endHooks: Pick<PartyHooks, 'onEnd' | 'onUnend'> = {
	onEnd: (item, outcome, seconds) =>
		logging('a song end', () =>
			recordEnd(getDb(), {
				itemId: item.id,
				session: sessions.current(),
				singer: item.singer,
				artist: item.artist,
				title: item.title,
				songId: item.songId ?? null,
				outcome,
				seconds,
				endedAt: Date.now()
			})
		),
	onUnend: (id) => logging('an undone skip', () => removeEnd(getDb(), id))
};

export const currentNightStats = () => nightStats(getDb(), sessions.peek());

// Read while the server starts, where a database it can't open must not stop the party.
export function nightEndsAt(): number | null {
	try {
		return sessions.endsAt();
	} catch (error) {
		console.error('[karaoke] could not read when the party ends:', error);
		return null;
	}
}
