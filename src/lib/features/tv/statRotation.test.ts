import { describe, test, expect } from 'vitest';
import { startRotation, step, staggerMs, isRotating, CARD_LIFE_MS } from './statRotation';

describe('stat rotation', () => {
	test('shows up to three cards, each changing once per card life', () => {
		expect(startRotation(7).slots).toEqual([0, 1, 2]);
		expect(staggerMs(7)).toBeCloseTo(CARD_LIFE_MS / 3);
		expect(startRotation(2).slots).toEqual([0, 1]);
	});

	test('replaces the oldest card with the next stat, one slot at a time', () => {
		let rotation = startRotation(5);
		rotation = step(rotation, 5);
		expect(rotation.slots).toEqual([3, 1, 2]);
		rotation = step(rotation, 5);
		expect(rotation.slots).toEqual([3, 4, 2]);
		rotation = step(rotation, 5);
		expect(rotation.slots).toEqual([3, 4, 0]);
		rotation = step(rotation, 5);
		expect(rotation.slots).toEqual([1, 4, 0]);
	});

	test('never shows one stat twice at once', () => {
		let rotation = startRotation(4);
		for (let i = 0; i < 40; i++) {
			rotation = step(rotation, 4);
			expect(new Set(rotation.slots).size).toBe(3);
		}
	});

	test('three or fewer stats just stay up', () => {
		expect(isRotating(3)).toBe(false);
		const rotation = startRotation(3);
		expect(step(rotation, 3)).toBe(rotation);
		expect(startRotation(0).slots).toEqual([]);
	});
});
