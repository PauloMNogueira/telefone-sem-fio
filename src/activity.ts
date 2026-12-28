import { addDays } from './scheduler';

/** Grades given per calendar day, keyed by `YYYY-MM-DD`. Days with no grades are absent. */
export type Activity = Record<string, number>;

/** Keeps only entries whose key is YYYY-MM-DD and whose value is a positive integer. Anything that is not a plain object gives {}. Pure. */
export function cleanActivity(data: unknown): Activity {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return {};
  return Object.fromEntries(
    Object.entries(data).filter(
      (entry): entry is [string, number] =>
        /^\d{4}-\d{2}-\d{2}$/.test(entry[0]) &&
        typeof entry[1] === 'number' &&
        Number.isInteger(entry[1]) &&
        entry[1] > 0,
    ),
  );
}

/** A copy of `activity` with `day`'s count increased by 1. Pure. */
export function addGrade(activity: Activity, day: string): Activity {
  return { ...activity, [day]: (activity[day] ?? 0) + 1 };
}

/** Days in a row with at least one grade, ending today; if today has none, ending yesterday. 0 if neither has any. Pure. */
export function streak(activity: Activity, today: string): number {
  let day = (activity[today] ?? 0) > 0 ? today : addDays(today, -1);
  let n = 0;
  while ((activity[day] ?? 0) > 0) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}
