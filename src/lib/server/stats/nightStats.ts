import type Database from 'better-sqlite3';
import type { NightStat } from '../../types';
import { sessionEnds } from '../songEnds';
import { allPlays } from '../playlog';
import { tonightStats, singerTally, wasSung } from './tonightStats';
import { pastStats } from './pastStats';

// Fewer than this and there's no night to sum up yet.
const MIN_SUNG = 3;

// The TV shows a few cards at a time in this order, so neighbours mix tonight and the record
// book. "lifetime" marks where each of tonight's singers' all-time cards goes, in turn.
const ORDER = [
	'songs-sung',
	'top-singer',
	'night-rank',
	'top-artist',
	'lifetime',
	'opener',
	'minutes',
	'duet-champ',
	'all-time-top',
	'singers',
	'lifetime',
	'artist-streak',
	'closer',
	'busiest-hour',
	'lifetime',
	'most-skipped'
];

function ordered(stats: NightStat[]): NightStat[] {
	const lifetimes = stats.filter((stat) => stat.key.startsWith('lifetime-'));
	const byKey = new Map(stats.map((stat) => [stat.key, stat]));
	return ORDER.map((key) => (key === 'lifetime' ? lifetimes.shift() : byKey.get(key))).filter(
		(stat): stat is NightStat => stat !== undefined
	);
}

export function nightStats(db: Database.Database, session: string | null): NightStat[] {
	if (!session) return [];
	const ends = sessionEnds(db, session);
	const sung = ends.filter(wasSung);
	if (sung.length < MIN_SUNG) return [];
	return ordered([...tonightStats(ends), ...pastStats(allPlays(db), session, singerTally(sung))]);
}
