import { isCardState, type States } from './scheduler';

const FORMAT = 'telefone-sem-fio-backup';

export type BackupResult =
  | { ok: true; deckText: string; states: States; skipped: number }
  | { ok: false; error: string };

export function createBackup(deckText: string, states: States, today: string): string {
  return JSON.stringify({ format: FORMAT, version: 1, exportedAt: today, deckText, states }, null, 2);
}

export function parseBackup(json: string): BackupResult {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, error: 'This file is not a backup (expected a JSON object).' };
  }
  const obj = data as Record<string, unknown>;
  if (obj.format !== FORMAT) return { ok: false, error: 'This file is not a Telefone sem fio backup.' };
  if (obj.version !== 1) return { ok: false, error: 'Unsupported backup version.' };
  if (typeof obj.deckText !== 'string') return { ok: false, error: 'The backup has no deck text.' };

  const states: States = {};
  let skipped = 0;
  const raw = obj.states;
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    for (const [id, value] of Object.entries(raw)) {
      if (id !== '__proto__' && isCardState(value)) states[id] = value;
      else skipped++;
    }
  }
  return { ok: true, deckText: obj.deckText, states, skipped };
}
