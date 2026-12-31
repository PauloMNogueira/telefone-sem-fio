import { cleanActivity, type Activity } from './activity';
import { isCardState, type CardState, type States } from './scheduler';

const DECK_KEY = 'fc.deckText';
const STATES_KEY = 'fc.states';

export type { States };

// localStorage can throw (disabled, private mode, quota exceeded). The app must
// keep working in that case, so every access is guarded.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.warn(`Could not save ${key}`, error);
  }
}

export function loadDeckText(): string | null {
  return read(DECK_KEY);
}

export function saveDeckText(text: string): void {
  write(DECK_KEY, text);
}

/** Missing or corrupt data gives an empty map; invalid entries are skipped. */
export function loadStates(): States {
  try {
    const data: unknown = JSON.parse(read(STATES_KEY) ?? '{}');
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data).filter((entry): entry is [string, CardState] => isCardState(entry[1])),
    );
  } catch {
    return {};
  }
}

export function saveStates(states: States): void {
  write(STATES_KEY, JSON.stringify(states));
}

const DAILY_KEY = 'fc.daily';
const SETTINGS_KEY = 'fc.settings';

export const DEFAULT_NEW_PER_DAY = 20;

function parseObject(raw: string | null): Record<string, unknown> | null {
  try {
    const data: unknown = JSON.parse(raw ?? 'null');
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return null;
    return data as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** New cards introduced today. Missing, invalid or stale (other day) data gives 0. */
export function loadNewSeen(today: string): number {
  const data = parseObject(read(DAILY_KEY));
  return data && data.day === today && isCount(data.newSeen) ? data.newSeen : 0;
}

export function saveNewSeen(today: string, newSeen: number): void {
  write(DAILY_KEY, JSON.stringify({ day: today, newSeen }));
}

/** Missing or invalid data gives the default of 20. */
export function loadNewPerDay(): number {
  const data = parseObject(read(SETTINGS_KEY));
  return data && isCount(data.newPerDay) ? data.newPerDay : DEFAULT_NEW_PER_DAY;
}

export function saveNewPerDay(newPerDay: number): void {
  write(SETTINGS_KEY, JSON.stringify({ newPerDay }));
}

const SHUFFLE_KEY = 'fc.shuffle';

/** True only if the stored value is exactly the JSON `true`. */
export function loadShuffle(): boolean {
  const raw = read(SHUFFLE_KEY);
  if (raw === null) return false;
  try {
    return JSON.parse(raw) === true;
  } catch {
    return false;
  }
}

export function saveShuffle(on: boolean): void {
  write(SHUFFLE_KEY, JSON.stringify(on));
}

const TYPE_ANSWER_KEY = 'fc.typeAnswer';

/** True only if the stored value is exactly the JSON `true`. */
export function loadTypeAnswer(): boolean {
  const raw = read(TYPE_ANSWER_KEY);
  if (raw === null) return false;
  try {
    return JSON.parse(raw) === true;
  } catch {
    return false;
  }
}

export function saveTypeAnswer(on: boolean): void {
  write(TYPE_ANSWER_KEY, JSON.stringify(on));
}

const ACTIVITY_KEY = 'fc.activity';

/** Missing or corrupt data gives {}; entries whose key is not YYYY-MM-DD or whose value is not a positive integer are skipped. */
export function loadActivity(): Activity {
  return cleanActivity(parseObject(read(ACTIVITY_KEY)));
}

export function saveActivity(activity: Activity): void {
  write(ACTIVITY_KEY, JSON.stringify(activity));
}

const SECTION_KEY = 'fc.section';

/** The stored section name, or '' if missing, invalid or not a string. */
export function loadSection(): string {
  const raw = read(SECTION_KEY);
  if (raw === null) return '';
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === 'string' ? value : '';
  } catch {
    return '';
  }
}

export function saveSection(name: string): void {
  write(SECTION_KEY, JSON.stringify(name));
}
