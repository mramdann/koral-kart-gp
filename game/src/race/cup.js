// The Koral Cup: one race on each island, points for every place, and the most points takes the cup.
import { ISLANDS } from '../track/islands.js';
import { RACERS } from './roster.js';

export const CUP_POINTS = [10, 7, 5, 3, 2, 1];

export function createCup() {
  const points = new Map(RACERS.map(({ id }) => [id, 0]));
  const cup = { round: 0, rounds: ISLANDS.length, scored: false, pointsOf, score, nextRound, standings, isOver, lastGain: new Map() };

  function pointsOf(racer) {
    return points.get(racer.id);
  }

  /** Pay out the race on the board, once: a kart still on track counts where it is running. */
  function score(ranking) {
    if (cup.scored) return;
    cup.scored = true;
    ranking.forEach(({ racer }, place) => {
      cup.lastGain.set(racer.id, CUP_POINTS[place]);
      points.set(racer.id, pointsOf(racer) + CUP_POINTS[place]);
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
