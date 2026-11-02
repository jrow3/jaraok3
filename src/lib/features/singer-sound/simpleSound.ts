import { CONTROLS, clampControl } from '../mixer/controls';
import type { SingerValues } from '../mixer/singerSound';

// A guest gets two sliders, 0 to 100, over the seven knobs. Echo is the repeat's level.
// Reverb moves the room's early bounces and its tail together, so the gap between them,
// which gives a starting point its character, stays as it was.

const toAmount = (value: number, range: { min: number; max: number }) =>
	Math.round(((value - range.min) / (range.max - range.min)) * 100);

// clampControl keeps the result inside the knob's range.
const fromAmount = (amount: number, range: { min: number; max: number }) => range.min + (amount / 100) * (range.max - range.min);

export const echoAmount = (values: SingerValues) => toAmount(values.echoLevel, CONTROLS.echoLevel);

export const withEcho = (amount: number): Pick<SingerValues, 'echoLevel'> => ({
	echoLevel: clampControl('echoLevel', fromAmount(amount, CONTROLS.echoLevel))
});

export const reverbAmount = (values: SingerValues) => toAmount(values.reverbTail, CONTROLS.reverbTail);

export function withReverb(values: SingerValues, amount: number): Pick<SingerValues, 'reverbTail' | 'reverbEarly'> {
	const reverbTail = clampControl('reverbTail', fromAmount(amount, CONTROLS.reverbTail));
	return {
		reverbTail,
		reverbEarly: clampControl('reverbEarly', values.reverbEarly + reverbTail - values.reverbTail)
	};
}
