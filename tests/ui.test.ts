// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, formatInterval, review, todayString } from '../src/scheduler';
import html from '../index.html?raw';

const body = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)![1].replace(/<script[\s\S]*?<\/script>/g, '');

let dispose: (() => void) | undefined;

async function boot(): Promise<void> {
  dispose?.();
  document.body.innerHTML = body;
  vi.resetModules();
  const app = await import('../src/app');
  dispose = app.init();
}

const $ = (id: string) => document.getElementById(id)!;
const click = (id: string) => $(id).click();
const key = (k: string) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

beforeEach(() => {
  localStorage.clear();
});

describe('ui', () => {
  it('loads the sample deck', async () => {
    await boot();
    click('load');
    expect($('summary').textContent).toBe('10 cards, 10 due today (0 review, 10 new).');
    expect(($('start') as HTMLButtonElement).disabled).toBe(false);
  });

  it('completes a session and shows 0 due', async () => {
    await boot();
    click('load');
    click('start');
    for (let i = 0; i < 10; i++) {
      key(' ');
      key('3');
    }
    expect($('complete').hidden).toBe(false);
    click('done');
    expect($('summary').textContent).toContain('0 due today');
  });

  it('re-queues Again exactly once', async () => {
    await boot();
    click('load');
    click('start');
    const first = $('front').textContent;
    key(' ');
    key('1');
    expect($('remaining').textContent).toBe('10 cards remaining');
    expect($('front').textContent).not.toBe(first);
    for (let i = 0; i < 9; i++) {
      key(' ');
      key('3');
    }
    expect($('front').textContent).toBe(first);
    key(' ');
    key('1');
    expect($('complete').hidden).toBe(false);
  });

  it('renders HTML in cards as literal text', async () => {
    await boot();
    ($('deck-text') as HTMLTextAreaElement).value = '<b>x</b> :: <img src=x onerror=alert(1)>';
    click('load');
    click('start');
    key(' ');
    expect($('card').querySelector('b, img')).toBeNull();
    expect($('front').textContent).toBe('<b>x</b>');
    expect($('answer').textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('keeps deck and due count after a reload', async () => {
    await boot();
    ($('deck-text') as HTMLTextAreaElement).value = 'a :: 1\nb :: 2';
    click('load');
    click('start');
    key(' ');
    key('3');
    await boot();
    expect(($('deck-text') as HTMLTextAreaElement).value).toBe('a :: 1\nb :: 2');
    expect($('summary').textContent).toBe('2 cards, 1 due today (0 review, 1 new).');
  });

  function setLimit(value: string): void {
    const input = $('new-per-day') as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('change'));
  }

  it('limits new cards per day', async () => {
    await boot();
    setLimit('3');
    click('load');
    expect($('summary').textContent).toBe(
      '10 cards, 3 due today (0 review, 3 new). 7 new waiting for later days.',
    );
    click('start');
    expect($('remaining').textContent).toBe('3 cards remaining');
    for (let i = 0; i < 3; i++) {
      key(' ');
      key('3');
    }
    expect($('complete').hidden).toBe(false);
    click('done');
    expect($('summary').textContent).toContain('0 due today');
    expect($('summary').textContent).toContain('7 new waiting');
    expect(($('start') as HTMLButtonElement).disabled).toBe(true);

    setLimit('5');
    expect($('summary').textContent).toContain('2 due today (0 review, 2 new)');

    await boot();
    expect(($('new-per-day') as HTMLInputElement).value).toBe('5');
    click('load');
    expect($('summary').textContent).toContain('2 due today (0 review, 2 new)');
  });

  it('clamps the limit and ignores empty entries', async () => {
    await boot();
    setLimit('2.9');
    expect(($('new-per-day') as HTMLInputElement).value).toBe('2');
    setLimit('');
    expect(($('new-per-day') as HTMLInputElement).value).toBe('2');
    setLimit('99999');
    expect(JSON.parse(localStorage.getItem('fc.settings')!)).toEqual({ newPerDay: 9999 });
  });

  it('counts a new card once even if graded Again then Good', async () => {
    await boot();
    setLimit('2');
    click('load');
    click('start');
    key(' ');
    key('1');
    for (let i = 0; i < 2; i++) {
      key(' ');
      key('3');
    }
    expect($('complete').hidden).toBe(false);
    expect(JSON.parse(localStorage.getItem('fc.daily')!).newSeen).toBe(2);
  });

  async function importText(text: string): Promise<void> {
    const input = $('import-file') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [new File([text], 'x.json')], configurable: true });
    input.dispatchEvent(new Event('change'));
  }

  it('rejects an invalid backup and changes nothing', async () => {
    await boot();
    click('load');
    await importText('nope');
    await vi.waitFor(() => expect($('summary').textContent).toContain('not valid JSON'));
    expect(localStorage.getItem('fc.deckText')).toBe(($('deck-text') as HTMLTextAreaElement).value);
  });

  it('imports a valid backup, replacing deck and states', async () => {
    await boot();
    vi.stubGlobal('confirm', () => true);
    const backup = JSON.stringify({
      format: 'telefone-sem-fio-backup',
      version: 1,
      exportedAt: '2026-01-01',
      deckText: 'q :: a',
      states: { zzz: { repetitions: 1, easiness: 2.5, interval: 1, due: '2999-01-01' }, bad: 1 },
    });
    await importText(backup);
    await vi.waitFor(() => expect($('summary').textContent).toContain('Backup imported (1 state, 1 skipped).'));
    expect(($('deck-text') as HTMLTextAreaElement).value).toBe('q :: a');
    expect(localStorage.getItem('fc.deckText')).toBe('q :: a');
    expect(Object.keys(JSON.parse(localStorage.getItem('fc.states')!))).toEqual(['zzz']);
    vi.unstubAllGlobals();
  });

  describe('undo and unsaved edits', () => {
    const grade3 = () => {
      key(' ');
      key('3');
    };
    const setText = (v: string) => {
      const t = $('deck-text') as HTMLTextAreaElement;
      t.value = v;
      t.dispatchEvent(new Event('input'));
    };
    const undoBtn = () => $('undo') as HTMLButtonElement;

    it('undo after Good restores card, counts and storage', async () => {
      await boot();
      click('load');
      click('start');
      grade3(); // first grade creates the storage entries
      const states = localStorage.getItem('fc.states');
      const daily = localStorage.getItem('fc.daily');
      const frontBefore = $('front').textContent;
      const remBefore = $('remaining').textContent;
      grade3();
      expect($('front').textContent).not.toBe(frontBefore);
      key('u');
      expect($('front').textContent).toBe(frontBefore);
      expect($('answer').hidden).toBe(true);
      expect($('remaining').textContent).toBe(remBefore);
      expect(localStorage.getItem('fc.states')).toBe(states);
      expect(localStorage.getItem('fc.daily')).toBe(daily);
    });

    it('undo after Again removes the re-queued copy', async () => {
      await boot();
      click('load');
      click('start');
      key(' ');
      key('1');
      key('u');
      for (let i = 0; i < 10; i++) grade3();
      expect($('complete').hidden).toBe(false);
    });

    it('undo from the complete screen brings the last card back', async () => {
      await boot();
      ($('deck-text') as HTMLTextAreaElement).value = 'a :: 1\nb :: 2';
      click('load');
      click('start');
      grade3();
      const last = $('front').textContent;
      grade3();
      expect($('complete').hidden).toBe(false);
      key(' ');
      key('1');
      expect($('complete').hidden).toBe(false);
      key('u');
      expect($('complete').hidden).toBe(true);
      expect($('front').textContent).toBe(last);
    });

    it('walks back several grades and clears history per session', async () => {
      await boot();
      click('load');
      click('start');
      expect(undoBtn().disabled).toBe(true);
      grade3();
      grade3();
      expect(undoBtn().disabled).toBe(false);
      click('undo');
      click('undo');
      expect($('remaining').textContent).toBe('10 cards remaining');
      expect(undoBtn().disabled).toBe(true);
      grade3();
      click('back');
      click('start');
      expect(undoBtn().disabled).toBe(true);
      key('u');
      expect($('remaining').textContent).toBe('9 cards remaining');
    });

    it('does not save an undone review', async () => {
      await boot();
      click('load');
      click('start');
      grade3();
      key('u');
      await boot();
      expect($('summary').textContent).toBe('10 cards, 10 due today (0 review, 10 new).');
    });

    it('flags unsaved deck edits and disables Start', async () => {
      await boot();
      click('load');
      const original = ($('deck-text') as HTMLTextAreaElement).value;
      setText(original + '\nx :: y');
      expect($('summary').textContent!.endsWith(' Unsaved changes: press Load to use them.')).toBe(true);
      expect(($('start') as HTMLButtonElement).disabled).toBe(true);
      setText(original);
      expect($('summary').textContent).not.toContain('Unsaved');
      expect(($('start') as HTMLButtonElement).disabled).toBe(false);
      setText(original + '\nx :: y');
      click('load');
      expect($('summary').textContent).toBe('11 cards, 11 due today (0 review, 11 new).');
      expect(($('start') as HTMLButtonElement).disabled).toBe(false);
    });
  });

  const intervals = () => [...document.querySelectorAll('#grades .interval')].map((e) => e.textContent);

  it('previews 1d, 1d, 1d, 4d for a never-seen card', async () => {
    await boot();
    click('load');
    click('start');
    key(' ');
    expect(intervals()).toEqual(['1d', '1d', '1d', '4d']);
  });

  it('previews intervals for a reviewed card', async () => {
    const today = todayString(new Date());
    const state = { repetitions: 2, easiness: 2.5, interval: 6, due: today };
    localStorage.setItem('fc.deckText', 'A :: B');
    const { parseDeck } = await import('../src/parser');
    const id = parseDeck('A :: B').cards[0].id;
    localStorage.setItem('fc.states', JSON.stringify({ [id]: state }));
    await boot();
    click('load');
    click('start');
    key(' ');
    const [again, hard, good, easy] = intervals();
    expect(again).toBe('1d');
    expect(good).toBe(formatInterval(review(state, 'good', today).interval));
    expect(hard).toBe(formatInterval(review(state, 'hard', today).interval));
    expect(easy).toBe(formatInterval(review(state, 'easy', today).interval));
    expect(again).not.toBe(good);
    expect([again, hard, good, easy]).toEqual(['1d', '7d', '15d', '20d']);
    expect(new Set([hard, good, easy]).size).toBe(3);
  });

  it('summarizes a session with an Again', async () => {
    await boot();
    click('load');
    click('start');
    key(' ');
    key('1');
    for (let i = 0; i < 10; i++) {
      key(' ');
      key('3');
    }
    expect($('session-summary').textContent).toBe('11 grades: 1 Again, 0 Hard, 10 Good, 0 Easy.');
  });

  it('keeps the summary correct after undo', async () => {
    localStorage.setItem('fc.deckText', 'A :: B\nC :: D');
    await boot();
    click('load');
    click('start');
    for (let i = 0; i < 2; i++) {
      key(' ');
      key('3');
    }
    expect($('session-summary').textContent).toBe('2 grades: 0 Again, 0 Hard, 2 Good, 0 Easy.');
    key('u');
    key(' ');
    key('4');
    expect($('session-summary').textContent).toBe('2 grades: 0 Again, 0 Hard, 1 Good, 1 Easy.');
  });

  describe('next review', () => {
    it('shows tomorrow on the complete screen and in the deck summary', async () => {
      await boot();
      click('load');
      click('start');
      for (let i = 0; i < 10; i++) {
        key(' ');
        key('3');
      }
      expect($('next-review').textContent).toBe('Next review: tomorrow, 10 cards.');
      expect($('next-review').hidden).toBe(false);
      click('done');
      expect($('summary').textContent).toContain('0 due today (0 review, 0 new). Next review: tomorrow, 10 cards.');
    });

    it('does not leave the line stale after undo', async () => {
      await boot();
      ($('deck-text') as HTMLTextAreaElement).value = 'a :: 1';
      click('load');
      click('start');
      key(' ');
      key('3');
      expect($('next-review').textContent).toBe('Next review: tomorrow, 1 card.');
      key('u');
      expect($('complete').hidden).toBe(true);
      key(' ');
      key('1');
      key(' ');
      key('3');
      expect($('complete').hidden).toBe(false);
      expect($('next-review').textContent).toBe('Next review: tomorrow, 1 card.');
    });

    it('shows a later day for a card saved as due in 4 days', async () => {
      const today = todayString(new Date());
      const day = addDays(today, 4);
      localStorage.setItem('fc.deckText', 'A :: B');
      const { parseDeck } = await import('../src/parser');
      const id = parseDeck('A :: B').cards[0].id;
      localStorage.setItem(
        'fc.states',
        JSON.stringify({ [id]: { repetitions: 2, easiness: 2.5, interval: 6, due: day } }),
      );
      await boot();
      click('load');
      expect($('summary').textContent).toBe(
        `1 card, 0 due today (0 review, 0 new). Next review: in 4 days (${day}), 1 card.`,
      );
    });

    it('omits the line when something is due', async () => {
      await boot();
      click('load');
      expect($('summary').textContent).not.toContain('Next review');
    });
  });
});

describe('edit', () => {
  const input = (id: string) => $(id) as HTMLInputElement;
  async function started(): Promise<void> {
    await boot();
    click('load');
    click('start');
  }

  it('edits the back of a card and saves the deck', async () => {
    await started();
    key(' ');
    key('3');
    click('edit');
    input('edit-back').value = 'Nippon';
    ($('edit-form') as HTMLFormElement).requestSubmit();
    expect($('edit-form').hidden).toBe(true);
    expect($('answer').hidden).toBe(true);
    key(' ');
    expect($('answer').textContent).toBe('Nippon');
    expect(($('deck-text') as HTMLTextAreaElement).value).toContain('Japan :: Nippon');
    expect(localStorage.getItem('fc.deckText')).toContain('Japan :: Nippon');
  });

  it('keeps the schedule across an edit', async () => {
    await started();
    const first = $('front').textContent!;
    key(' ');
    key('1');
    for (let i = 0; i < 9; i++) {
      key(' ');
      key('3');
    }
    expect($('front').textContent).toBe(first);
    const before = Object.keys(JSON.parse(localStorage.getItem('fc.states')!));
    key('e');
    input('edit-back').value = 'changed';
    click('edit-save');
    key(' ');
    key('3');
    expect($('complete').hidden).toBe(false);
    const after = Object.keys(JSON.parse(localStorage.getItem('fc.states')!));
    expect(after.length).toBe(10);
    expect(after.filter((k) => !before.includes(k)).length).toBe(1);
    click('done');
    expect($('summary').textContent).toContain('0 due today');
  });

  it('ignores shortcuts while the form is open', async () => {
    await started();
    const remaining = $('remaining').textContent;
    key('e');
    key(' ');
    key('3');
    key('u');
    expect($('answer').hidden).toBe(true);
    expect($('remaining').textContent).toBe(remaining);
    expect($('edit-form').hidden).toBe(false);
  });

  it('cancels with Escape', async () => {
    await started();
    const before = localStorage.getItem('fc.deckText');
    const text = $('front').textContent;
    key('e');
    input('edit-front').value = 'zzz';
    key('Escape');
    expect($('edit-form').hidden).toBe(true);
    expect($('front').textContent).toBe(text);
    expect(localStorage.getItem('fc.deckText')).toBe(before);
  });

  it('shows an error for a duplicate card', async () => {
    await started();
    key('e');
    input('edit-front').value = 'Japan';
    input('edit-back').value = 'Tokyo';
    click('edit-save');
    expect($('edit-error').textContent).toBe('Another card already has this text.');
    expect($('edit-form').hidden).toBe(false);
  });

  it('disables Undo after a successful edit', async () => {
    await started();
    key(' ');
    key('3');
    expect(($('undo') as HTMLButtonElement).disabled).toBe(false);
    key('e');
    input('edit-back').value = 'other';
    click('edit-save');
    expect(($('undo') as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('card list', () => {
  const rows = () => Array.from($('card-rows').querySelectorAll('tr'));
  const cells = (tr: Element) =>
    Array.from(tr.querySelectorAll('td'))
      .slice(0, 5)
      .map((td) => td.textContent);

  it('is hidden before Load and lists the loaded deck after', async () => {
    await boot();
    expect($('card-list').hidden).toBe(true);
    click('load');
    expect($('card-list').hidden).toBe(false);
    expect($('card-list').querySelector('summary')!.textContent).toBe('Cards (10)');
    expect(rows()).toHaveLength(10);
    expect(cells(rows()[0])).toEqual(['2', 'France', 'Paris', 'New', '—']);
  });

  it('shows Tomorrow and 1d after a session', async () => {
    await boot();
    click('load');
    click('start');
    for (let i = 0; i < 10; i++) {
      key(' ');
      key('3');
    }
    click('done');
    for (const tr of rows()) expect(cells(tr).slice(3)).toEqual(['Tomorrow', '1d']);
  });

  it('keeps open state across re-renders', async () => {
    await boot();
    click('load');
    ($('card-list') as HTMLDetailsElement).open = true;
    $('new-per-day').dispatchEvent(new Event('change'));
    expect(($('card-list') as HTMLDetailsElement).open).toBe(true);
    expect(rows()).toHaveLength(10);
  });

  it('renders card text as text', async () => {
    await boot();
    ($('deck-text') as HTMLTextAreaElement).value = '<b>x</b> :: y';
    click('load');
    expect(cells(rows()[0])[1]).toBe('<b>x</b>');
    expect(rows()[0].querySelector('b')).toBeNull();
  });

  it('ignores unsaved edits', async () => {
    await boot();
    click('load');
    const ta = $('deck-text') as HTMLTextAreaElement;
    ta.value += '\nextra :: card';
    ta.dispatchEvent(new Event('input'));
    expect(rows()).toHaveLength(10);
  });
});

describe('card list edit', () => {
  const rows = () => Array.from($('card-rows').querySelectorAll('tr'));
  const cells = (tr: Element) => Array.from(tr.querySelectorAll('td')).map((td) => td.textContent);
  const field = (id: string) => $(id) as HTMLInputElement;
  const form = () => $('list-edit-form') as HTMLFormElement;
  const open = (i = 0) => (rows()[i].querySelector('button.row-edit') as HTMLButtonElement).click();
  const typeInto = (id: string, v: string) => {
    field(id).value = v;
  };
  const dirty = () => {
    const ta = $('deck-text') as HTMLTextAreaElement;
    ta.value += '\nextra :: card';
    ta.dispatchEvent(new Event('input'));
  };

  it('puts an Edit button in every row', async () => {
    await boot();
    click('load');
    rows().forEach((tr) => {
      const tds = tr.querySelectorAll('td');
      expect(tds).toHaveLength(6);
      const b = tds[5].querySelector('button.row-edit') as HTMLButtonElement;
      expect(b.textContent).toBe('Edit');
      expect(b.disabled).toBe(false);
      expect(b.getAttribute('aria-label')).toBe(`Edit line ${tds[0].textContent}`);
    });
    expect(rows()[0].querySelector('button')!.getAttribute('aria-label')).toBe('Edit line 2');
  });

  it('opens the form for a row', async () => {
    await boot();
    click('load');
    open();
    expect(form().hidden).toBe(false);
    expect($('list-edit-title').textContent).toBe('Editing line 2');
    expect(field('list-edit-front').value).toBe('France');
    expect(field('list-edit-back').value).toBe('Paris');
    expect(document.activeElement).toBe($('list-edit-front'));
  });

  it('saves a change', async () => {
    await boot();
    click('load');
    open();
    typeInto('list-edit-back', 'Paris, FR');
    form().requestSubmit();
    expect(form().hidden).toBe(true);
    expect(cells(rows()[0])[2]).toBe('Paris, FR');
    const text = ($('deck-text') as HTMLTextAreaElement).value;
    expect(text.split('\n')).toContain('France :: Paris, FR');
    expect(localStorage.getItem('fc.deckText')).toBe(text);
  });

  it('keeps the schedule', async () => {
    await boot();
    click('load');
    click('start');
    for (let i = 0; i < 10; i++) {
      key(' ');
      key('3');
    }
    click('done');
    open();
    typeInto('list-edit-back', 'Paris, FR');
    form().requestSubmit();
    expect(cells(rows()[0]).slice(2, 5)).toEqual(['Paris, FR', 'Tomorrow', '1d']);
    expect($('summary').textContent).toContain('0 due today');
    expect(Object.keys(JSON.parse(localStorage.getItem('fc.states')!))).toHaveLength(10);
  });

  it('shows errors and changes nothing', async () => {
    await boot();
    click('load');
    const before = ($('deck-text') as HTMLTextAreaElement).value;
    open();
    typeInto('list-edit-front', '');
    form().requestSubmit();
    expect($('list-edit-error').textContent).toBe('Both sides need text.');
    typeInto('list-edit-front', 'Japan');
    typeInto('list-edit-back', 'Tokyo');
    form().requestSubmit();
    expect($('list-edit-error').textContent).toBe('Another card already has this text.');
    expect(form().hidden).toBe(false);
    expect(($('deck-text') as HTMLTextAreaElement).value).toBe(before);
    expect(localStorage.getItem('fc.deckText')).toBe(before);
  });

  it('closes on an unchanged save', async () => {
    await boot();
    click('load');
    const saved = localStorage.getItem('fc.deckText');
    open();
    form().requestSubmit();
    expect(form().hidden).toBe(true);
    expect(localStorage.getItem('fc.deckText')).toBe(saved);
  });

  it('disables buttons while dirty', async () => {
    await boot();
    click('load');
    const ta = $('deck-text') as HTMLTextAreaElement;
    const original = ta.value;
    dirty();
    for (const b of document.querySelectorAll<HTMLButtonElement>('button.row-edit')) expect(b.disabled).toBe(true);
    ta.value = original;
    ta.dispatchEvent(new Event('input'));
    for (const b of document.querySelectorAll<HTMLButtonElement>('button.row-edit')) expect(b.disabled).toBe(false);
  });

  it('refuses to save while dirty', async () => {
    await boot();
    click('load');
    const saved = localStorage.getItem('fc.deckText');
    open();
    typeInto('list-edit-back', 'changed');
    dirty();
    form().requestSubmit();
    expect($('list-edit-error').textContent).toBe('The deck has unsaved changes: press Load first.');
    expect(form().hidden).toBe(false);
    expect(localStorage.getItem('fc.deckText')).toBe(saved);
  });

  it('closes on Cancel and Escape', async () => {
    await boot();
    click('load');
    open();
    click('list-edit-cancel');
    expect(form().hidden).toBe(true);
    open();
    $('list-edit-front').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(form().hidden).toBe(true);
  });

  it('closes on Load', async () => {
    await boot();
    click('load');
    open();
    click('load');
    expect(form().hidden).toBe(true);
  });

  it('survives other re-renders', async () => {
    await boot();
    click('load');
    open();
    $('new-per-day').dispatchEvent(new Event('change'));
    expect(form().hidden).toBe(false);
    expect($('list-edit-title').textContent).toBe('Editing line 2');
    expect(field('list-edit-front').value).toBe('France');
  });

  it('treats card text as text', async () => {
    await boot();
    ($('deck-text') as HTMLTextAreaElement).value = '<b>x</b> :: y';
    click('load');
    open();
    expect(field('list-edit-front').value).toBe('<b>x</b>');
    expect($('list-edit-title').textContent).toBe('Editing line 1');
  });
});

describe('card list filter', () => {
  const rows = () => Array.from($('card-rows').querySelectorAll('tr'));
  const cells = (tr: Element) => Array.from(tr.querySelectorAll('td')).map((td) => td.textContent);
  const field = (id: string) => $(id) as HTMLInputElement;
  const form = () => $('list-edit-form') as HTMLFormElement;
  const open = (i = 0) => (rows()[i].querySelector('button.row-edit') as HTMLButtonElement).click();
  const filter = (v: string) => {
    field('card-filter').value = v;
    $('card-filter').dispatchEvent(new Event('input'));
  };
  const title = () => document.querySelector('#card-list summary')!.textContent;

  it('narrows to one row', async () => {
    await boot();
    click('load');
    filter('brasilia');
    expect(rows()).toHaveLength(1);
    expect(cells(rows()[0])[1]).toBe('Brazil');
    expect(title()).toBe('Cards (1 of 10)');
  });

  it('filters by front or back in deck order', async () => {
    await boot();
    click('load');
    filter('an');
    expect(title()).toBe('Cards (5 of 10)');
    expect(rows().map((r) => cells(r)[1])).toEqual(['France', 'Japan', 'Canada', 'Australia', 'Thailand']);
  });

  it('shows the empty message and clears', async () => {
    await boot();
    click('load');
    filter('zzz');
    expect($('card-filter-empty').hidden).toBe(false);
    expect(rows()).toHaveLength(0);
    expect(title()).toBe('Cards (0 of 10)');
    filter('');
    expect($('card-filter-empty').hidden).toBe(true);
    expect(rows()).toHaveLength(10);
    expect(title()).toBe('Cards (10)');
  });

  it('survives Load', async () => {
    await boot();
    click('load');
    filter('brasilia');
    click('load');
    expect(rows()).toHaveLength(1);
    expect(field('card-filter').value).toBe('brasilia');
  });

  it('gives every row a distinct data-id', async () => {
    await boot();
    click('load');
    const ids = rows().map((r) => (r as HTMLElement).dataset.id);
    ids.forEach((id) => expect(id).toBeTruthy());
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps the editor open while filtering and focuses the filter after save', async () => {
    await boot();
    click('load');
    open(0);
    filter('tokyo');
    expect(form().hidden).toBe(false);
    expect(field('list-edit-front').value).toBe('France');
    expect(field('list-edit-back').value).toBe('Paris');
    field('list-edit-back').value = 'Paris, FR';
    form().requestSubmit();
    expect(form().hidden).toBe(true);
    expect(($('deck-text') as HTMLTextAreaElement).value).toContain('France :: Paris, FR');
    expect(document.activeElement).toBe($('card-filter'));
  });

  it('focuses the row button after Cancel', async () => {
    await boot();
    click('load');
    open(2);
    click('list-edit-cancel');
    expect(document.activeElement).toBe(rows()[2].querySelector('button.row-edit'));
  });

  it('focuses the row button after Escape', async () => {
    await boot();
    click('load');
    open(0);
    $('list-edit-front').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.activeElement).toBe(rows()[0].querySelector('button.row-edit'));
  });

  it('focuses the new row after a changed save', async () => {
    await boot();
    click('load');
    open(0);
    field('list-edit-back').value = 'Paris, FR';
    form().requestSubmit();
    const row = rows().find((r) => cells(r)[1] === 'France' && cells(r)[2] === 'Paris, FR')!;
    expect(document.activeElement).toBe(row.querySelector('button.row-edit'));
  });

  it('Load does not move focus to a row', async () => {
    await boot();
    click('load');
    open(0);
    click('load');
    expect(form().hidden).toBe(true);
    expect((document.activeElement as HTMLElement).classList.contains('row-edit')).toBe(false);
  });
});

describe('card list delete', () => {
  const rows = () => Array.from($('card-rows').querySelectorAll('tr'));
  const cells = (tr: Element) => Array.from(tr.querySelectorAll('td')).map((td) => td.textContent);
  const btn = (i: number) => rows()[i].querySelector('button.row-edit') as HTMLButtonElement;
  const open = (i = 0) => btn(i).click();
  const area = () => $('deck-text') as HTMLTextAreaElement;
  const dirty = () => {
    area().value += '\nextra :: card';
    area().dispatchEvent(new Event('input'));
  };
  const confirmStub = vi.fn();
  const answer = (v: boolean) => {
    confirmStub.mockReset();
    confirmStub.mockReturnValue(v);
    vi.stubGlobal('confirm', confirmStub);
  };
  const title = () => document.querySelector('#card-list summary')!.textContent;
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('deletes the card after confirming', async () => {
    answer(true);
    await boot();
    click('load');
    open();
    click('list-edit-delete');
    expect(($('list-edit-form') as HTMLFormElement).hidden).toBe(true);
    expect(title()).toBe('Cards (9)');
    expect(rows().map((r) => cells(r)[1])).not.toContain('France');
    expect(area().value).not.toContain('France :: Paris');
    expect(localStorage.getItem('fc.deckText')).not.toContain('France :: Paris');
  });

  it('removes only that cards state', async () => {
    answer(true);
    await boot();
    click('load');
    click('start');
    for (let i = 0; i < 10; i++) {
      key(' ');
      key('3');
    }
    click('done');
    const before = JSON.parse(localStorage.getItem('fc.states')!);
    expect(Object.keys(before)).toHaveLength(10);
    const franceId = (rows()[0] as HTMLElement).dataset.id!;
    expect(before[franceId]).toBeDefined();
    open();
    click('list-edit-delete');
    const after = JSON.parse(localStorage.getItem('fc.states')!);
    expect(Object.keys(after)).toHaveLength(9);
    expect(after[franceId]).toBeUndefined();
    for (const id of Object.keys(after)) expect(after[id]).toEqual(before[id]);
  });

  it('changes nothing when declined', async () => {
    answer(false);
    await boot();
    click('load');
    open();
    click('list-edit-delete');
    expect(($('list-edit-form') as HTMLFormElement).hidden).toBe(false);
    expect(($('list-edit-front') as HTMLInputElement).value).toBe('France');
    expect(($('list-edit-back') as HTMLInputElement).value).toBe('Paris');
    expect(area().value).toContain('France :: Paris');
    expect(rows()).toHaveLength(10);
  });

  it('refuses when the deck is dirty', async () => {
    answer(true);
    await boot();
    click('load');
    open();
    dirty();
    click('list-edit-delete');
    expect($('list-edit-error').textContent).toBe('The deck has unsaved changes: press Load first.');
    expect(confirmStub).not.toHaveBeenCalled();
    expect(area().value).toContain('France :: Paris');
  });

  it('asks with the card text', async () => {
    answer(false);
    await boot();
    click('load');
    open();
    click('list-edit-delete');
    expect(confirmStub).toHaveBeenCalledWith('Delete "France :: Paris"? Its schedule is removed too.');
  });

  it('focuses the row that takes its place', async () => {
    answer(true);
    await boot();
    click('load');
    const fourth = cells(rows()[3])[1];
    open(2);
    click('list-edit-delete');
    expect(cells(rows()[2])[1]).toBe(fourth);
    expect(document.activeElement).toBe(btn(2));
  });

  it('focuses the filter when no row is left', async () => {
    answer(true);
    await boot();
    click('load');
    (document.getElementById('card-filter') as HTMLInputElement).value = 'brasilia';
    $('card-filter').dispatchEvent(new Event('input'));
    open();
    click('list-edit-delete');
    expect(title()).toBe('Cards (0 of 9)');
    expect($('card-filter-empty').hidden).toBe(false);
    expect(document.activeElement).toBe($('card-filter'));
  });

  it('focuses the filter when cancelling with unsaved changes', async () => {
    await boot();
    click('load');
    open();
    dirty();
    click('list-edit-cancel');
    expect(document.activeElement).toBe($('card-filter'));
  });
});

describe('forecast', () => {
  const lis = () => Array.from($('forecast-days').querySelectorAll('li')).map((l) => l.textContent!);
  const reviewAll = async () => {
    await boot();
    click('load');
    click('start');
    for (let i = 0; i < 10; i++) {
      key(' ');
      key('3');
    }
    click('done');
  };

  it('is hidden for a fresh deck', async () => {
    await boot();
    click('load');
    expect(($('forecast') as HTMLElement).hidden).toBe(true);
  });

  it('lists 8 entries summing to the reviewed cards', async () => {
    await reviewAll();
    expect(($('forecast') as HTMLElement).hidden).toBe(false);
    const items = lis();
    expect(items).toHaveLength(8);
    expect(items[0]).toBe('Today: 0');
    expect(items[7].startsWith('Later: ')).toBe(true);
    expect(items.reduce((n, t) => n + Number(t.split(': ')[1]), 0)).toBe(10);
  });

  it('matches the review count of the summary', async () => {
    const { parseDeck } = await import('../src/parser');
    const { SAMPLE_DECK } = await import('../src/sample');
    const cards = parseDeck(SAMPLE_DECK).cards;
    const today = todayString(new Date());
    const past = { repetitions: 2, easiness: 2.5, interval: 6, due: addDays(today, -3) };
    localStorage.setItem('fc.deckText', SAMPLE_DECK);
    localStorage.setItem('fc.states', JSON.stringify({ [cards[0].id]: past, [cards[1].id]: past }));
    await boot();
    expect(lis()[0]).toBe('Today: 2');
    expect($('summary').textContent).toContain('(2 review,');
  });

  it('ignores unsaved textarea changes', async () => {
    await reviewAll();
    const before = lis();
    const area = $('deck-text') as HTMLTextAreaElement;
    area.value += '\nX :: Y';
    area.dispatchEvent(new Event('input', { bubbles: true }));
    expect(lis()).toEqual(before);
  });
});

describe('orphans', () => {
  const confirmStub = vi.fn();
  const answer = (v: boolean) => {
    confirmStub.mockReset();
    confirmStub.mockReturnValue(v);
    vi.stubGlobal('confirm', confirmStub);
  };
  const area = () => $('deck-text') as HTMLTextAreaElement;
  const hidden = () => ($('orphans') as HTMLElement).hidden;
  const text = 'Saved schedules for cards no longer in the deck: ';
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  const setup = async () => {
    const { parseDeck } = await import('../src/parser');
    const { SAMPLE_DECK } = await import('../src/sample');
    const cards = parseDeck(SAMPLE_DECK).cards;
    const s = { repetitions: 2, easiness: 2.5, interval: 6, due: addDays(todayString(new Date()), 3) };
    const states = { [cards[0].id]: s, 'gone-1': s, 'gone-2': s };
    localStorage.setItem('fc.deckText', SAMPLE_DECK);
    localStorage.setItem('fc.states', JSON.stringify(states));
    await boot();
    return { cards, s, states };
  };

  it('is hidden without orphans', async () => {
    await boot();
    expect(hidden()).toBe(true);
  });

  it('shows the count', async () => {
    await setup();
    expect(hidden()).toBe(false);
    expect($('orphans-text').textContent).toBe(`${text}2.`);
  });

  it('forgets after confirm', async () => {
    const { cards, s } = await setup();
    answer(true);
    click('forget-orphans');
    expect(confirmStub).toHaveBeenCalledWith(
      'Forget 2 saved schedule(s) for cards no longer in the deck? This cannot be undone.',
    );
    expect(JSON.parse(localStorage.getItem('fc.states')!)).toEqual({ [cards[0].id]: s });
    expect(hidden()).toBe(true);
    expect(document.activeElement).toBe($('deck-text'));
  });

  it('keeps everything when declined', async () => {
    const { states } = await setup();
    answer(false);
    click('forget-orphans');
    expect(JSON.parse(localStorage.getItem('fc.states')!)).toEqual(states);
    expect(hidden()).toBe(false);
  });

  it('is disabled for a dirty deck and ignores unsaved text', async () => {
    await setup();
    area().value += '\nX :: Y';
    area().dispatchEvent(new Event('input'));
    expect(($('forget-orphans') as HTMLButtonElement).disabled).toBe(true);
    expect($('orphans-text').textContent).toBe(`${text}2.`);
  });

  it('appears after editing a line and loading', async () => {
    await boot();
    click('load');
    click('start');
    for (let i = 0; i < 10; i++) {
      key(' ');
      key('3');
    }
    click('done');
    area().value = area().value.replace('France :: Paris', 'France :: Paris!');
    area().dispatchEvent(new Event('input'));
    click('load');
    expect($('orphans-text').textContent).toBe(`${text}1.`);
  });

  it('focuses the textarea after deleting the last card', async () => {
    localStorage.setItem('fc.deckText', 'A :: B');
    await boot();
    answer(true);
    ($('card-rows').querySelector('button.row-edit') as HTMLButtonElement).click();
    click('list-edit-delete');
    expect(document.activeElement).toBe($('deck-text'));
  });
});

describe('activity', () => {
  const today = () => todayString(new Date());
  const act = () => JSON.parse(localStorage.getItem('fc.activity') ?? '{}');
  const gradeOne = (g: string) => {
    key(' ');
    key(g);
  };

  it('is hidden on a fresh boot', async () => {
    await boot();
    expect(($('activity') as HTMLElement).hidden).toBe(true);
  });

  it('counts grades and saves them', async () => {
    await boot();
    click('load');
    click('start');
    for (let i = 0; i < 10; i++) gradeOne('3');
    click('done');
    expect($('activity').textContent).toBe('Reviewed today: 10.');
    expect(($('activity') as HTMLElement).hidden).toBe(false);
    expect(act()).toEqual({ [today()]: 10 });
  });

  it('undo restores the saved count', async () => {
    await boot();
    click('load');
    click('start');
    gradeOne('3');
    expect(act()).toEqual({ [today()]: 1 });
    key('u');
    expect(act()[today()]).toBeUndefined();
  });

  it('counts an Again and its requeued grade', async () => {
    await boot();
    click('load');
    click('start');
    gradeOne('1');
    for (let i = 0; i < 10; i++) gradeOne('3');
    click('done');
    expect($('activity').textContent).toBe('Reviewed today: 11.');
  });

  it('shows the streak', async () => {
    const t = today();
    const prior = { [addDays(t, -1)]: 2, [addDays(t, -2)]: 5, [addDays(t, -3)]: 1 };
    localStorage.setItem('fc.activity', JSON.stringify(prior));
    await boot();
    expect($('activity').textContent).toBe('Reviewed today: 0. Streak: 3 days.');
    click('load');
    click('start');
    gradeOne('3');
    click('done');
    expect($('activity').textContent).toBe('Reviewed today: 1. Streak: 4 days.');
  });

  it('is not changed by importing a backup', async () => {
    const before = JSON.stringify({ '2026-01-01': 3 });
    localStorage.setItem('fc.activity', before);
    await boot();
    vi.stubGlobal('confirm', () => true);
    const backup = JSON.stringify({
      format: 'telefone-sem-fio-backup',
      version: 1,
      exportedAt: '2026-01-01',
      deckText: 'q :: a',
      states: {},
    });
    const input = $('import-file') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [new File([backup], 'x.json')], configurable: true });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect($('summary').textContent).toContain('Backup imported'));
    expect(localStorage.getItem('fc.activity')).toBe(before);
    vi.unstubAllGlobals();
  });

  const mkBackup = (extra: object) =>
    JSON.stringify({
      format: 'telefone-sem-fio-backup',
      version: 1,
      exportedAt: '2026-01-01',
      deckText: 'q :: a',
      states: {},
      ...extra,
    });
  const doImport = (text: string) => {
    const input = $('import-file') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [new File([text], 'x.json')], configurable: true });
    input.dispatchEvent(new Event('change'));
  };

  it('is included in an exported backup', async () => {
    localStorage.setItem('fc.activity', JSON.stringify({ [today()]: 3 }));
    await boot();
    let blob: Blob | undefined;
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = ((b: Blob) => {
      blob = b;
      return 'blob:x';
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = () => {};
    try {
      click('export');
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
    }
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(blob!);
    });
    expect(JSON.parse(text).activity).toEqual({ [today()]: 3 });
  });

  it('is replaced by importing a backup that has it', async () => {
    localStorage.setItem('fc.activity', JSON.stringify({ '2026-01-01': 3 }));
    await boot();
    vi.stubGlobal('confirm', () => true);
    const imported = { [addDays(today(), -1)]: 2, [addDays(today(), -2)]: 1 };
    doImport(mkBackup({ activity: imported }));
    await vi.waitFor(() => expect($('summary').textContent).toContain('Backup imported'));
    expect(act()).toEqual(imported);
    expect($('activity').textContent).toBe('Reviewed today: 0. Streak: 2 days.');
    vi.unstubAllGlobals();
  });

  it('is unchanged when the import is cancelled', async () => {
    const before = JSON.stringify({ '2026-01-01': 3 });
    localStorage.setItem('fc.activity', before);
    await boot();
    const confirmSpy = vi.fn(() => false);
    vi.stubGlobal('confirm', confirmSpy);
    doImport(mkBackup({ activity: { '2026-02-02': 9 } }));
    await vi.waitFor(() => expect(confirmSpy).toHaveBeenCalled());
    expect(localStorage.getItem('fc.activity')).toBe(before);
    vi.unstubAllGlobals();
  });
});

describe('shuffle', () => {
  const box = () => $('shuffle') as HTMLInputElement;
  const tick = (on: boolean) => {
    box().checked = on;
    box().dispatchEvent(new Event('change', { bubbles: true }));
  };
  afterEach(() => vi.restoreAllMocks());

  it('is off by default and keeps deck order', async () => {
    await boot();
    expect(box().checked).toBe(false);
    click('load');
    click('start');
    expect($('front').textContent).toBe('France');
  });

  it('saves the setting and restores it after boot', async () => {
    await boot();
    tick(true);
    expect(localStorage.getItem('fc.shuffle')).toBe('true');
    await boot();
    expect(box().checked).toBe(true);
  });

  it('shows every card once in shuffled order', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    await boot();
    tick(true);
    click('load');
    click('start');
    expect($('front').textContent).not.toBe('France');
    const seen: string[] = [];
    for (let i = 0; i < 10; i++) {
      seen.push($('front').textContent!);
      key(' ');
      key('3');
    }
    expect(new Set(seen).size).toBe(10);
    expect($('complete').hidden).toBe(false);
  });

  it('still re-queues Again once at the end', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    await boot();
    tick(true);
    click('load');
    click('start');
    const first = $('front').textContent;
    key(' ');
    key('1');
    for (let i = 0; i < 9; i++) {
      key(' ');
      key('3');
    }
    expect($('front').textContent).toBe(first);
  });

  it('unticking restores deck order', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    await boot();
    tick(true);
    tick(false);
    click('load');
    click('start');
    expect($('front').textContent).toBe('France');
  });
});
