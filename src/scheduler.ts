export interface CardState {
  repetitions: number;
  easiness: number;
  /** Days between the last review and the next one. */
  interval: number;
  /** Local calendar day, "YYYY-MM-DD". */
  due: string;
}

export type States = Record<string, CardState>;

export type Grade = 'again' | 'hard' | 'good' | 'easy';

const QUALITY: Record<Grade, number> = { again: 1, hard: 3, good: 4, easy: 5 };
const INITIAL_EASINESS = 2.5;
const MIN_EASINESS = 1.3;
/** Hard grows a mature interval by about this factor (at least one day). */
const HARD_FACTOR = 1.2;
/** Easy multiplies the Good interval by this (at least one extra day). */
const EASY_BONUS = 1.3;
/** Interval, in days, after an Easy on a never-seen card. */
const EASY_FIRST_INTERVAL = 4;

function formatDay(year: number, month: number, day: number): string {
  const pad = (n: number, width: number) => String(n).padStart(width, '0');
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/** The calendar day of `d` in the local time zone. */
export function todayString(d: Date): string {
  return formatDay(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function addDays(day: string, n: number): string {
  const [year, month, date] = day.split('-').map(Number);
  // Arithmetic in UTC, so daylight saving changes cannot skip or repeat a day.
  const result = new Date(Date.UTC(year, month - 1, date + n));
  return formatDay(result.getUTCFullYear(), result.getUTCMonth() + 1, result.getUTCDate());
}

/** Whole calendar days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const utc = (day: string): number => {
    const [year, month, date] = day.split('-').map(Number);
    return Date.UTC(year, month - 1, date);
  };
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

export function newState(today: string): CardState {
  return { repetitions: 0, easiness: INITIAL_EASINESS, interval: 0, due: today };
}

/** SM-2 with grade-dependent intervals (Hard < Good < Easy). Returns a new state; does not modify the input. */
export function review(state: CardState, grade: Grade, today: string): CardState {
  const q = QUALITY[grade];
  let { repetitions, interval } = state;

  if (q < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    let good: number;
    if (repetitions === 0) good = 1;
    else if (repetitions === 1) good = 6;
    else good = Math.round(interval * state.easiness);

    if (grade === 'hard') {
      interval =
        repetitions === 0 ? 1 : Math.min(good, Math.max(interval + 1, Math.round(interval * HARD_FACTOR)));
    } else if (grade === 'easy') {
      interval =
        repetitions === 0 ? EASY_FIRST_INTERVAL : Math.max(good + 1, Math.round(good * EASY_BONUS));
    } else {
      interval = good;
    }
    interval = Math.max(1, interval);
    repetitions += 1;
  }

  const easiness = Math.max(
    MIN_EASINESS,
    state.easiness + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
  );

  return { repetitions, easiness, interval, due: addDays(today, interval) };
}

export function isDue(state: CardState | undefined, today: string): boolean {
  return state === undefined || state.due <= today;
}

/** True if `value` has the shape of a saved CardState. */
export function isCardState(value: unknown): value is CardState {
  if (typeof value !== 'object' || value === null) return false;
  const s = value as Record<string, unknown>;
  return (
    Number.isFinite(s.repetitions) &&
    Number.isFinite(s.easiness) &&
    Number.isFinite(s.interval) &&
    typeof s.due === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(s.due)
  );
}

/** The interval, in days, that each grade would give the card today. Pure. */
export function previewIntervals(state: CardState | undefined, today: string): Record<Grade, number> {
  const base = state ?? newState(today);
  return {
    again: review(base, 'again', today).interval,
    hard: review(base, 'hard', today).interval,
    good: review(base, 'good', today).interval,
    easy: review(base, 'easy', today).interval,
  };
}

/** Short label for an interval: 5d, 2mo, 1.5y. */
export function formatInterval(days: number): string {
  if (days < 30) return `${days}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${(days / 365).toFixed(1).replace(/\.0$/, '')}y`;
}
