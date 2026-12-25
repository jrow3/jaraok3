// The host page's default singer: songs the host queued without a name aren't anyone's.
const HOST_DEFAULT = 'guest';

// A "+" counts only with spaces round it: "jr1+2" is one person's joke name, not a duet.
const SEPARATOR = /\s*(?:&|\/|,|\band\b)\s*|\s+\+\s+/i;

export interface Singer {
	/** Lower-cased, so "voh" and "Voh" are one person. */
	key: string;
	/** As first written. */
	name: string;
}

// "Voh & XTINE" is two people singing one song: each gets the credit.
export function singersOf(entry: string): Singer[] {
	return entry
		.split(SEPARATOR)
		.map((name) => name.trim())
		.filter((name) => name.length > 0 && name.toLowerCase() !== HOST_DEFAULT)
		.map((name) => ({ key: name.toLowerCase(), name }));
}

export function isDuet(entry: string): boolean {
	return singersOf(entry).length > 1;
}

export interface Tally {
	key: string;
	name: string;
	count: number;
}

// Highest count first; a tie goes to whoever got there first, which is the order seen.
export function tally(names: Singer[]): Tally[] {
	const byKey = new Map<string, Tally>();
	for (const { key, name } of names) {
		const entry = byKey.get(key) ?? { key, name, count: 0 };
		entry.count++;
		byKey.set(key, entry);
	}
	return [...byKey.values()].sort((a, b) => b.count - a.count);
}
