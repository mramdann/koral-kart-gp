// The two Grand Prix cups: three islands each, points for all twelve places, and the most points
// takes the cup. Lagoon Cup is the bright half of the archipelago; Caldera Cup is the wild one.
import { ISLANDS } from '../track/islands.js';
import { RACERS } from './roster.js';

/** Points for first to twelfth: every finisher scores. */
export const CUP_POINTS = [16, 13, 11, 9, 8, 7, 6, 5, 4, 3, 2, 1];

export const CUPS = [
  { id: 'lagoon', name: 'Lagoon Cup', islands: [0, 1, 2], mood: 'Koral · Kabut · Lampion' },
  { id: 'caldera', name: 'Caldera Cup', islands: [3, 4, 5], mood: 'Bara · Batu · Puncak' },
];

export function createCup(cupIndex = 0) {
  const pick = CUPS[Math.max(0, Math.min(CUPS.length - 1, cupIndex))];
  const points = new Map(RACERS.map(({ id }) => [id, 0]));
  const cup = {
    index: CUPS.indexOf(pick), id: pick.id, name: pick.name, islands: [...pick.islands],
    round: 0, rounds: pick.islands.length, scored: false, pointsOf, score, nextRound, standings, isOver, lastGain: new Map(),
    islandAt: (round) => ISLANDS[pick.islands[round]],
  };

  function pointsOf(racer) {
    return points.get(racer.id);
  }

  /** Pay out the race on the board, once: a kart still on track counts where it is running. */
  function score(ranking) {
    if (cup.scored) return;
    cup.scored = true;
    ranking.forEach(({ racer }, place) => {
      const gain = CUP_POINTS[place] ?? 0;
      cup.lastGain.set(racer.id, gain);
      points.set(racer.id, pointsOf(racer) + gain);
    });
  }

  function nextRound() {
    cup.round += 1;
    cup.scored = false;
  }

  /** Racers by points; level on points, the better place in the latest race goes first. */
  function standings() {
    return [...RACERS].sort((a, b) => pointsOf(b) - pointsOf(a) || (cup.lastGain.get(b.id) ?? 0) - (cup.lastGain.get(a.id) ?? 0));
  }

  function isOver() {
    return cup.scored && cup.round === cup.rounds - 1;
  }

  return cup;
}
