import { describe, expect, it } from 'vitest';
import type { QueueItem } from '../types';
import { createNextUpWatch } from './nextUp';

const song = (id: string, status?: QueueItem['status']) =>
	({ id, artist: 'A', title: id, singer: 'S', source: 'local', owner: 'o', status }) as QueueItem;

describe('createNextUpWatch', () => {
	it('names a song once, when it becomes next', () => {
		const watch = createNextUpWatch();
		expect(watch({ queue: [song('a'), song('b')] })?.id).toBe('a');
		expect(watch({ queue: [song('a'), song('b')] })).toBeNull();
		expect(watch({ queue: [song('b')] })?.id).toBe('b');
	});
	it('passes over a song still downloading, as the stage does', () => {
		const watch = createNextUpWatch();
		expect(watch({ queue: [song('a', 'downloading'), song('b')] })?.id).toBe('b');
	});
	it('stays quiet when a song that already had its buzz comes up again', () => {
		const watch = createNextUpWatch();
		watch({ queue: [song('a'), song('b')] });
		watch({ queue: [song('b'), song('a')] });
		expect(watch({ queue: [song('a'), song('b')] })).toBeNull();
	});
	it('says nothing for an empty line', () => {
		expect(createNextUpWatch()({ queue: [] })).toBeNull();
	});
});
