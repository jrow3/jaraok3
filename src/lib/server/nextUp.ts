import { isPlayable } from '../playable';
import type { PartySnapshot, QueueItem } from '../types';

// Which song just became next in line, once per song: a song that drops back and comes
// up again (a download ahead turns ready, the host reorders) has already had its buzz.
// The same rule the guest page uses to vibrate while it is open.
export function createNextUpWatch() {
	const buzzedIds = new Set<string>();
	return (snapshot: Pick<PartySnapshot, 'queue'>): QueueItem | null => {
		const next = snapshot.queue.find(isPlayable);
		if (!next || buzzedIds.has(next.id)) return null;
		buzzedIds.add(next.id);
		return next;
	};
}
