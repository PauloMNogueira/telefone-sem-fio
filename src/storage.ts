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
