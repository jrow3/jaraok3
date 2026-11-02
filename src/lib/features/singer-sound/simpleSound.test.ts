import { describe, expect, it } from 'vitest';
import { STARTING_POINTS } from '../mixer/singerSound';
import { echoAmount, reverbAmount, withEcho, withReverb } from './simpleSound';

const hall = STARTING_POINTS.find((point) => point.id === 'hall')!.values;
const dry = STARTING_POINTS.find((point) => point.id === 'dry')!.values;

describe('echo slider', () => {
	it('runs from off at 0 to full level at 100', () => {
		expect(withEcho(0)).toEqual({ echoLevel: -60 });
		expect(withEcho(100)).toEqual({ echoLevel: 0 });
	});
	it('reads back the amount it set', () => {
		expect(echoAmount({ ...dry, ...withEcho(40) })).toBe(40);
	});
});

describe('reverb slider', () => {
	it('moves early bounces and tail together, keeping the gap between them', () => {
		const next = withReverb(hall, 50);
		expect(next.reverbTail).toBe(-35);
		expect(next.reverbEarly - next.reverbTail).toBe(hall.reverbEarly - hall.reverbTail);
	});
	it('turns the room all the way down at 0, never below the knobs range', () => {
		expect(withReverb(hall, 0)).toEqual({ reverbTail: -70, reverbEarly: -70 });
	});
	it('reads back the amount it set', () => {
		expect(reverbAmount({ ...dry, ...withReverb(dry, 60) })).toBe(60);
	});
});
