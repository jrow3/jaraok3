const MAX_SLOTS = 3;
// How long each card stays up; the slots change one at a time, spread across it.
export const CARD_LIFE_MS = 8000;

export interface Rotation {
	/** Which stat (by index) each slot shows. */
	slots: number[];
	/** The stat to show next. */
	next: number;
	/** The slot that has shown its stat the longest, and changes next. */
	oldest: number;
}

export function slotCount(statCount: number): number {
	return Math.min(MAX_SLOTS, statCount);
}

export function isRotating(statCount: number): boolean {
	return statCount > MAX_SLOTS;
}

export function staggerMs(statCount: number): number {
	return CARD_LIFE_MS / Math.max(1, slotCount(statCount));
}

export function startRotation(statCount: number): Rotation {
	const slots = Array.from({ length: slotCount(statCount) }, (_, i) => i);
	return { slots, next: slots.length % Math.max(1, statCount), oldest: 0 };
}

// The oldest card makes way for the next stat. The cards on screen are always the latest
// run of consecutive stats, so with more stats than slots the next one is never already up.
export function step(rotation: Rotation, statCount: number): Rotation {
	if (!isRotating(statCount)) return rotation;
	const slots = rotation.slots.map((stat, i) => (i === rotation.oldest ? rotation.next : stat));
	return { slots, next: (rotation.next + 1) % statCount, oldest: (rotation.oldest + 1) % slots.length };
}
