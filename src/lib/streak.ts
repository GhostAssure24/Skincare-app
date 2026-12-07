import { shiftKey } from "./dates";

export type StreakResult = {
  /** Jours consécutifs complétés, se terminant aujourd'hui ou hier */
  current: number;
  best: number;
  todayDone: boolean;
};

/**
 * Une série reste active tant que la veille est complète : on ne la casse pas
 * le matin avant que l'utilisateur ait eu le temps de faire sa routine.
 */
export function computeStreak(completeDays: Iterable<string>, today: string): StreakResult {
  const days = new Set(completeDays);
  const todayDone = days.has(today);

  let current = 0;
  let cursor = todayDone ? today : shiftKey(today, -1);
  while (days.has(cursor)) {
    current++;
    cursor = shiftKey(cursor, -1);
  }

  let best = 0;
  for (const day of days) {
    if (days.has(shiftKey(day, -1))) continue; // pas un début de série
    let length = 0;
    let c = day;
    while (days.has(c)) {
      length++;
      c = shiftKey(c, 1);
    }
    best = Math.max(best, length);
  }

  return { current, best: Math.max(best, current), todayDone };
}
