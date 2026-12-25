import type { NightStat } from '../../types';
import type { SongEnd } from '../songEnds';
import { singersOf, isDuet, tally, type Tally } from './singerNames';
import { plural } from './wording';

const HOUR_MS = 3_600_000;
const MIN_STREAK = 3;

// A skip still had someone on the mic; a song that never played didn't.
export const wasSung = (end: SongEnd) => end.outcome === 'sung' || end.outcome === 'skipped';

export const singerTally = (ends: SongEnd[]): Tally[] => tally(ends.flatMap((end) => singersOf(end.singer)));

const namesOf = (end: SongEnd) => singersOf(end.singer).map((singer) => singer.name).join(' & ');

function topSinger(sung: SongEnd[]): NightStat | null {
	const top = singerTally(sung)[0];
	return top ? { key: 'top-singer', label: 'Top singer', value: top.name, detail: plural(top.count, 'song') } : null;
}

function topArtist(sung: SongEnd[]): NightStat | null {
	const top = tally(sung.map((end) => ({ key: end.artist.toLowerCase(), name: end.artist })))[0];
	if (!top || top.count < 2) return null;
	return { key: 'top-artist', label: 'Most-sung artist', value: top.name, detail: plural(top.count, 'song') };
}

function totals(sung: SongEnd[]): NightStat[] {
	const stats: NightStat[] = [{ key: 'songs-sung', label: 'Songs sung', value: String(sung.length), detail: 'tonight' }];
	const singers = singerTally(sung).length;
	if (singers > 1) stats.push({ key: 'singers', label: 'Singers', value: String(singers), detail: 'on the mic tonight' });
	const seconds = sung.reduce((sum, end) => sum + (end.seconds ?? 0), 0);
	if (seconds >= 60) stats.push({ key: 'minutes', label: 'Minutes on the mic', value: String(Math.round(seconds / 60)) });
	return stats;
}

function busiestHour(sung: SongEnd[]): NightStat | null {
	const byHour = new Map<number, number>();
	for (const end of sung) {
		const hour = Math.floor(end.endedAt / HOUR_MS) * HOUR_MS;
		byHour.set(hour, (byHour.get(hour) ?? 0) + 1);
	}
	if (byHour.size < 2) return null;
	const [at, count] = [...byHour].sort((a, b) => b[1] - a[1])[0];
	return { key: 'busiest-hour', label: 'Busiest hour', value: '', at, detail: plural(count, 'song') };
}

function bookends(sung: SongEnd[]): NightStat[] {
	const named = sung.filter((end) => namesOf(end));
	const first = named.at(0);
	const last = named.at(-1);
	if (!first || !last || first === last) return [];
	return [
		{ key: 'opener', label: 'Opened the night', value: namesOf(first), detail: first.title },
		{ key: 'closer', label: 'Closing act', value: namesOf(last), detail: last.title }
	];
}

function duetChamp(sung: SongEnd[]): NightStat | null {
	const top = singerTally(sung.filter((end) => isDuet(end.singer)))[0];
	if (!top || top.count < 2) return null;
	return { key: 'duet-champ', label: 'Duet champ', value: top.name, detail: plural(top.count, 'duet') };
}

function mostSkipped(ends: SongEnd[]): NightStat | null {
	const top = singerTally(ends.filter((end) => end.outcome === 'skipped'))[0];
	if (!top || top.count < 2) return null;
	return { key: 'most-skipped', label: 'Most skipped', value: top.name, detail: plural(top.count, 'skip') };
}

function artistStreak(sung: SongEnd[]): NightStat | null {
	let best = { artist: '', length: 0 };
	let run = { artist: '', length: 0 };
	for (const end of sung) {
		const isSame = end.artist.toLowerCase() === run.artist.toLowerCase();
		run = { artist: isSame ? run.artist : end.artist, length: isSame ? run.length + 1 : 1 };
		if (run.length > best.length) best = run;
	}
	if (best.length < MIN_STREAK) return null;
	return { key: 'artist-streak', label: 'Longest streak', value: best.artist, detail: `${best.length} in a row` };
}

// Every stat about tonight that has something to say; ends are in the order they happened.
export function tonightStats(ends: SongEnd[]): NightStat[] {
	const sung = ends.filter(wasSung);
	return [
		...totals(sung),
		topSinger(sung),
		topArtist(sung),
		busiestHour(sung),
		...bookends(sung),
		duetChamp(sung),
		mostSkipped(ends),
		artistStreak(sung)
	].filter((stat): stat is NightStat => stat !== null);
}
