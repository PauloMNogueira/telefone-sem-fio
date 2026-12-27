import { addDays } from './scheduler';

/** Grades given per calendar day, keyed by `YYYY-MM-DD`. Days with no grades are absent. */
export type Activity = Record<string, number>;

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
