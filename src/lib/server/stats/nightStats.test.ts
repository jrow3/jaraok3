import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import type { NightStat, SongOutcome } from '../../types';
import { recordEnd } from '../songEnds';
import { recordPlay } from '../playlog';
import { nightStats } from './nightStats';

const HOUR = 3_600_000;
const T0 = 1_800_000_000_000;

describe('nightStats', () => {
	let db: Database.Database;
	let n: number;
	beforeEach(() => {
		db = new Database(':memory:');
		n = 0;
	});
	afterEach(() => db.close());

	const sang = (singer: string, artist: string, outcome: SongOutcome = 'sung', at = T0 + n * 60_000, seconds: number | null = 180) => {
		n++;
		recordEnd(db, { itemId: `q${n}`, session: 's1', singer, artist, title: `Song ${n}`, songId: n, outcome, seconds, endedAt: at });
	};
	const picked = (singer: string, session: string, times = 1) => {
		for (let i = 0; i < times; i++) recordPlay(db, { artist: 'A', title: 'T', singer, session });
	};
	const byKey = (stats: NightStat[]) => Object.fromEntries(stats.map((stat) => [stat.key, stat]));

	test('says nothing until three songs have been sung', () => {
		sang('Voh', 'ABBA');
		sang('XTINE', 'Queen');
		sang('JR3', 'Toto', 'failed');
		expect(nightStats(db, 's1')).toEqual([]);
		expect(nightStats(db, null)).toEqual([]);
	});

	test('top singer, top artist and totals count songs sung, not failed ones', () => {
		sang('Voh', 'ABBA');
		sang('voh', 'ABBA', 'skipped');
		sang('XTINE', 'Queen');
		sang('XTINE', 'Queen', 'failed');
		sang('XTINE', 'Queen', 'failed');
		const stats = byKey(nightStats(db, 's1'));
		expect(stats['songs-sung'].value).toBe('3');
		expect(stats['top-singer']).toMatchObject({ value: 'Voh', detail: '2 songs' });
		expect(stats['top-artist']).toMatchObject({ value: 'ABBA', detail: '2 songs' });
		expect(stats['singers'].value).toBe('2');
		expect(stats['minutes'].value).toBe('9');
	});

	test('a duet credits both singers, and the host default "Guest" is nobody', () => {
		sang('Voh & XTINE', 'ABBA');
		sang('XTINE and JR3', 'Queen');
		sang('Guest', 'Toto');
		sang('jr1+2', 'Toto');
		const stats = byKey(nightStats(db, 's1'));
		expect(stats['top-singer']).toMatchObject({ value: 'XTINE', detail: '2 songs' });
		expect(stats['duet-champ']).toMatchObject({ value: 'XTINE', detail: '2 duets' });
		expect(stats['singers'].value).toBe('4');
		expect(stats['closer'].value).toBe('jr1+2');
		expect(stats['songs-sung'].value).toBe('4');
	});

	test('awards: opener, closer, most skipped, artist streak, busiest hour', () => {
		sang('Voh', 'ABBA', 'sung', T0);
		sang('JR3', 'Queen', 'skipped', T0 + HOUR);
		sang('JR3', 'Queen', 'skipped', T0 + HOUR + 60_000);
		sang('XTINE', 'Queen', 'sung', T0 + HOUR + 120_000);
		const stats = byKey(nightStats(db, 's1'));
		expect(stats['opener']).toMatchObject({ value: 'Voh', detail: 'Song 1' });
		expect(stats['closer']).toMatchObject({ value: 'XTINE', detail: 'Song 4' });
		expect(stats['most-skipped']).toMatchObject({ value: 'JR3', detail: '2 skips' });
		expect(stats['artist-streak']).toMatchObject({ value: 'Queen', detail: '3 in a row' });
		expect(stats['busiest-hour']).toMatchObject({ at: T0 + HOUR - (T0 % HOUR), detail: '3 songs' });
	});

	test('stats with nothing to say are left out', () => {
		sang('Voh', 'ABBA', 'sung', T0, null);
		sang('XTINE', 'Queen', 'sung', T0, null);
		sang('JR3', 'Toto', 'sung', T0, null);
		const keys = nightStats(db, 's1').map((stat) => stat.key);
		sang('Voh & XTINE', 'Blondie', 'sung', T0, null);
		for (const missing of ['top-artist', 'duet-champ', 'most-skipped', 'artist-streak', 'minutes', 'busiest-hour', 'night-rank']) {
			expect(keys).not.toContain(missing);
		}
	});

	test('the record book ranks tonight against past parties by songs picked', () => {
		picked('Voh', 's-old', 30);
		picked('XTINE', 's-older', 6);
		picked('Stray', 's-test', 1);
		picked('Voh', 's1', 4);
		picked('XTINE', 's1', 4);
		sang('Voh', 'ABBA');
		sang('Voh', 'ABBA');
		sang('XTINE', 'Queen');
		const stats = byKey(nightStats(db, 's1'));
		expect(stats['night-rank']).toMatchObject({ value: '2nd biggest night', detail: '8 songs picked · 3 parties' });
		expect(stats['all-time-top']).toMatchObject({ value: 'Voh', detail: '34 songs picked' });
		expect(stats['lifetime-xtine']).toMatchObject({ value: 'XTINE', detail: '10 songs picked over 2 parties' });
		expect(stats['lifetime-voh']).toBeUndefined();
	});

	test('a first party has no record book', () => {
		picked('Voh', 's1', 3);
		sang('Voh', 'ABBA');
		sang('Voh', 'ABBA');
		sang('Voh', 'ABBA');
		const keys = nightStats(db, 's1').map((stat) => stat.key);
		expect(keys).not.toContain('night-rank');
		expect(keys).not.toContain('all-time-top');
	});

	test('every card makes it into the order, with all-time cards spread apart', () => {
		picked('Voh', 's-old', 10);
		picked('XTINE', 's-old', 10);
		picked('JR3', 's-old', 10);
		picked('hannie', 's-old', 10);
		for (const singer of ['Voh & XTINE', 'JR3', 'hannie']) picked(singer, 's1', 2);
		sang('Voh & XTINE', 'Queen', 'sung', T0);
		sang('Voh & XTINE', 'Queen', 'skipped', T0 + HOUR);
		sang('JR3', 'Queen', 'skipped', T0 + HOUR);
		sang('JR3', 'ABBA', 'skipped', T0 + HOUR);
		sang('hannie', 'Toto', 'sung', T0 + HOUR);
		const keys = nightStats(db, 's1').map((stat) => stat.key);
		expect([...keys].sort()).toEqual(
			[
				'songs-sung', 'singers', 'minutes', 'top-singer', 'top-artist', 'busiest-hour', 'opener', 'closer',
				'duet-champ', 'most-skipped', 'artist-streak', 'night-rank', 'all-time-top',
				'lifetime-xtine', 'lifetime-jr3', 'lifetime-hannie'
			].sort()
		);
		const lifetimeAt = keys.flatMap((key, i) => (key.startsWith('lifetime-') ? [i] : []));
		expect(lifetimeAt.every((at, i) => i === 0 || at - lifetimeAt[i - 1] > 1)).toBe(true);
	});
});
