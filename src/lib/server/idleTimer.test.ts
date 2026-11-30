import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { idleTimer } from './idleTimer';

describe('idleTimer', () => {
	let onIdle: ReturnType<typeof vi.fn<() => void>>;

	beforeEach(() => {
		vi.useFakeTimers();
		onIdle = vi.fn<() => void>();
	});
	afterEach(() => vi.useRealTimers());

	test('fires once the quiet time has passed since it was made', () => {
		idleTimer(1000, onIdle);
		vi.advanceTimersByTime(999);
		expect(onIdle).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(onIdle).toHaveBeenCalledOnce();
	});

	test('activity starts the count over', () => {
		const touch = idleTimer(1000, onIdle);
		vi.advanceTimersByTime(900);
		touch();
		vi.advanceTimersByTime(900);
		expect(onIdle).not.toHaveBeenCalled();
		vi.advanceTimersByTime(100);
		expect(onIdle).toHaveBeenCalledOnce();
	});
});
