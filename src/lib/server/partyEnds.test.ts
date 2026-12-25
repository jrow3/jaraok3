import { describe, test, expect, beforeEach } from 'vitest';
import { PartyState } from './party';

const local = (singer: string, title: string) => ({ source: 'local' as const, songId: 1, artist: 'Artist', title, singer });

describe('PartyState end hooks', () => {
	let ends: { id: string; outcome: string; seconds: number | null }[];
	let unends: string[];
	let party: PartyState;
	beforeEach(() => {
		ends = [];
		unends = [];
		party = new PartyState({
			onEnd: (item, outcome, seconds) => ends.push({ id: item.id, outcome, seconds }),
			onUnend: (id) => unends.push(id)
		});
	});

	test('reports each song that leaves the stage, with how far in it got', () => {
		const first = party.addOrStart(local('Voh', 'One'));
		party.add(local('XTINE', 'Two'));
		party.noteProgress(first.id, 95, 200);
		party.nextFrom(first.id, 'skipped');
		expect(ends).toEqual([{ id: first.id, outcome: 'skipped', seconds: 95 }]);
	});

	test('a song finished in its last stretch counts in full', () => {
		const first = party.addOrStart(local('Voh', 'One'));
		party.noteProgress(first.id, 180, 200);
		party.nextFrom(first.id, 'sung');
		expect(ends[0].seconds).toBe(200);
	});

	test('no progress from the TV leaves the length unknown', () => {
		const first = party.addOrStart(local('Voh', 'One'));
		party.nextFrom(first.id, 'failed');
		expect(ends).toEqual([{ id: first.id, outcome: 'failed', seconds: null }]);
	});

	test("a removal from the line isn't a song that ended on stage", () => {
		party.addOrStart(local('Voh', 'One'));
		const waiting = party.add(local('XTINE', 'Two'));
		party.remove(waiting.id, 'removed');
		expect(ends).toEqual([]);
	});

	test('undoing a skip takes its end back', () => {
		const first = party.addOrStart(local('Voh', 'One'));
		party.add(local('XTINE', 'Two'));
		party.nextFrom(first.id, 'skipped');
		expect(party.unskip(first.id)).toBe(true);
		expect(unends).toEqual([first.id]);
	});

	test('ending the night forgets what was sung, but not what is on stage or waiting', () => {
		const first = party.addOrStart(local('Voh', 'One'));
		party.add(local('XTINE', 'Two'));
		party.add(local('JR3', 'Three'));
		party.nextFrom(first.id, 'skipped');
		party.endNight();
		const snapshot = party.snapshot();
		expect(snapshot).toMatchObject({ sungCount: 0, sung: [], ended: [], history: [] });
		expect(snapshot.current?.title).toBe('Two');
		expect(snapshot.queue.map((item) => item.title)).toEqual(['Three']);
		expect(party.unskip(first.id)).toBe(false);
	});
});
