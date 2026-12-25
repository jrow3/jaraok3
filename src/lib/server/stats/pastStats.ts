import type { NightStat } from '../../types';
import { singersOf, tally, type Tally } from './singerNames';
import { plural, ordinal } from './wording';

// Fewer picks than this is a test or a stray add, not a party to rank against.
const MIN_PARTY_PICKS = 5;
const LIFETIME_CARDS = 3;

export interface LoggedPick {
	singer: string;
	session: string;
}

// The play log records picks, not songs sung, and it's the only history from before
// songs' outcomes were kept: so these cards say "picked".
export function pastStats(picks: LoggedPick[], session: string, tonightSingers: Tally[]): NightStat[] {
	const parties = partySizes(picks, session);
	if (parties.size < 2) return [];
	const allTime = tally(picks.flatMap((pick) => singersOf(pick.singer)));
	const top = allTime[0];
	const stats = [nightRank(parties, session)];
	if (top) stats.push({ key: 'all-time-top', label: 'All-time top singer', value: top.name, detail: `${plural(top.count, 'song')} picked` });
	return [...stats, ...lifetimes(picks, allTime, tonightSingers, top?.key)];
}

function partySizes(picks: LoggedPick[], session: string): Map<string, number> {
	const sizes = new Map<string, number>();
	for (const pick of picks) sizes.set(pick.session, (sizes.get(pick.session) ?? 0) + 1);
	for (const [key, size] of sizes) if (size < MIN_PARTY_PICKS && key !== session) sizes.delete(key);
	return sizes;
}

function nightRank(parties: Map<string, number>, session: string): NightStat {
	const tonight = parties.get(session) ?? 0;
	const rank = 1 + [...parties.values()].filter((size) => size > tonight).length;
	return {
		key: 'night-rank',
		label: 'Record book',
		value: rank === 1 ? 'Biggest night ever' : `${ordinal(rank)} biggest night`,
		detail: `${plural(tonight, 'song')} picked · ${plural(parties.size, 'party', 'parties')}`
	};
}

// Tonight's busiest singers who've been to other parties, with their whole history.
function lifetimes(picks: LoggedPick[], allTime: Tally[], tonightSingers: Tally[], skipKey?: string): NightStat[] {
	return tonightSingers
		.filter((singer) => singer.key !== skipKey)
		.map((singer) => ({
			singer,
			parties: partiesOf(picks, singer.key),
			total: allTime.find((entry) => entry.key === singer.key)?.count ?? 0
		}))
		.filter(({ parties }) => parties > 1)
		.slice(0, LIFETIME_CARDS)
		.map(({ singer, parties, total }) => ({
			key: `lifetime-${singer.key}`,
			label: 'All-time',
			value: singer.name,
			detail: `${plural(total, 'song')} picked over ${plural(parties, 'party', 'parties')}`
		}));
}

function partiesOf(picks: LoggedPick[], key: string): number {
	const sessions = picks.filter((pick) => singersOf(pick.singer).some((singer) => singer.key === key));
	return new Set(sessions.map((pick) => pick.session)).size;
}
