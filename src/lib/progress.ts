import "server-only";
import { prisma } from "./prisma";
import { dbDateKey, keyToDbDate, shiftKey, toDateKey } from "./dates";
import { computeStreak, type StreakResult } from "./streak";

/**
 * Un jour est "complet" quand toutes les routines quotidiennes actives
 * (matin et soir) ont été validées. Les routines hebdomadaires ne comptent pas.
 */
export async function getStreak(userId: string, dailyRoutineIds: string[]): Promise<StreakResult & { week: { key: string; done: boolean }[] }> {
  const today = toDateKey();
  const since = keyToDbDate(shiftKey(today, -365));

  const logs = dailyRoutineIds.length
    ? await prisma.routineLog.findMany({
        where: { userId, routineId: { in: dailyRoutineIds }, date: { gte: since } },
        select: { routineId: true, date: true },
      })
    : [];

  const byDay = new Map<string, Set<string>>();
  for (const log of logs) {
    const key = dbDateKey(log.date);
    if (!byDay.has(key)) byDay.set(key, new Set());
    byDay.get(key)!.add(log.routineId);
  }

  const completeDays = [...byDay.entries()]
    .filter(([, ids]) => dailyRoutineIds.length > 0 && dailyRoutineIds.every((id) => ids.has(id)))
    .map(([key]) => key);

  const complete = new Set(completeDays);
  const week = Array.from({ length: 7 }, (_, i) => {
    const key = shiftKey(today, i - 6);
    return { key, done: complete.has(key) };
  });

  return { ...computeStreak(completeDays, today), week };
}
