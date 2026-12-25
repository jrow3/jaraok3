import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { nightTimer } from './nightTimer';

describe('nightTimer', () => {
	beforeEach(() => vi.useFakeTimers({ now: 0 }));
	afterEach(() => vi.useRealTimers());

	test('fires once the party has been quiet until its end', () => {
		const onEnd = vi.fn();
		let endsAt: number | null = 1000;
		const schedule = nightTimer(() => endsAt, onEnd);
		schedule();
		vi.advanceTimersByTime(600);
		endsAt = 1600;
		schedule();
		vi.advanceTimersByTime(600);
		expect(onEnd).not.toHaveBeenCalled();
		vi.advanceTimersByTime(400);
		expect(onEnd).toHaveBeenCalledTimes(1);
	});

	test('sets nothing when no party is running', () => {
		const onEnd = vi.fn();
		const schedule = nightTimer(() => null, onEnd);
		schedule();
		vi.runAllTimers();
		expect(onEnd).not.toHaveBeenCalled();
	});
});
