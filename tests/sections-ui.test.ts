// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

const TWO = '# Capitals\nFrance :: Paris\nJapan :: Tokyo\n# Verbs\nser :: to be\nter :: to have\nir :: to go';

const loadText = (text: string) => {
  ($('deck-text') as HTMLTextAreaElement).value = text;
  click('load');
};
const pick = (name: string) => {
  const sel = $('section') as HTMLSelectElement;
  sel.value = name;
  sel.dispatchEvent(new Event('change', { bubbles: true }));
};
const options = () => Array.from(($('section') as HTMLSelectElement).options).map((o) => o.textContent);

beforeEach(() => {
  localStorage.clear();
});

describe('study sections', () => {
  it('hides the picker for the sample deck', async () => {
    await boot();
    click('load');
    expect($('section-picker').hidden).toBe(true);
  });

  it('lists All cards and the sections', async () => {
    await boot();
    loadText(TWO);
    expect($('section-picker').hidden).toBe(false);
    expect(options()).toEqual(['All cards (5 due)', 'Capitals (2 due)', 'Verbs (3 due)']);
    expect(($('section') as HTMLSelectElement).value).toBe('');
    expect($('summary').textContent).toMatch(/^5 cards, 5 due today/);
  });

  it('picking a section saves it and narrows the summary', async () => {
    await boot();
    loadText(TWO);
    pick('Verbs');
    expect(localStorage.getItem('fc.section')).toBe('"Verbs"');
    expect($('summary').textContent).toMatch(/^Section "Verbs": 3 cards, 3 due today \(0 review, 3 new\)\./);
  });

  it('starts a session with only that section', async () => {
    await boot();
    loadText(TWO);
    pick('Verbs');
    click('start');
    expect($('remaining').textContent).toBe('3 cards remaining');
    expect($('front').textContent).toBe('ser');
  });

  it('restores the saved section after reload', async () => {
    localStorage.setItem('fc.section', '"Verbs"');
    localStorage.setItem('fc.deckText', TWO);
    await boot();
    expect(($('section') as HTMLSelectElement).value).toBe('Verbs');
    expect($('summary').textContent).toMatch(/^Section "Verbs"/);
  });

  it('falls back to All cards without overwriting a missing section', async () => {
    await boot();
    loadText(TWO);
    pick('Verbs');
    loadText('# Capitals\nFrance :: Paris\n# Rivers\nNile :: Egypt');
    expect(($('section') as HTMLSelectElement).value).toBe('');
    expect($('summary').textContent).not.toMatch(/^Section/);
    expect(localStorage.getItem('fc.section')).toBe('"Verbs"');
  });

  it('Next review follows the section', async () => {
    await boot();
    loadText(TWO);
    pick('Capitals');
    click('start');
    key(' ');
    key('3');
    key(' ');
    key('3');
    click('done');
    pick('Verbs');
    click('start');
    for (let i = 0; i < 3; i++) {
      key(' ');
      key('4');
    }
    expect($('next-review').textContent).toMatch(/^Next review: in 4 days \(.*\), 3 cards\.$/);
    expect($('next-review').textContent).not.toMatch(/tomorrow/);
    click('done');
    expect($('summary').textContent).toContain($('next-review').textContent!);
  });

  const NO_CAPITALS = 'France :: Paris\nJapan :: Tokyo\n# Verbs\nser :: to be\nter :: to have\nir :: to go';

  it('a hidden picker means All cards, and the choice comes back', async () => {
    await boot();
    loadText(TWO);
    pick('Verbs');
    loadText(NO_CAPITALS);
    expect($('section-picker').hidden).toBe(true);
    expect($('summary').textContent).toMatch(/^5 cards, 5 due today/);
    click('start');
    expect($('remaining').textContent).toBe('5 cards remaining');
    expect(localStorage.getItem('fc.section')).toBe('"Verbs"');
    click('back');
    loadText(TWO);
    expect(($('section') as HTMLSelectElement).value).toBe('Verbs');
    expect($('summary').textContent).toMatch(/^Section "Verbs"/);
  });

  it('restart with one section ignores the saved choice', async () => {
    localStorage.setItem('fc.section', '"Verbs"');
    localStorage.setItem('fc.deckText', 'ser :: to be\n# Verbs\nter :: to have');
    await boot();
    expect($('section-picker').hidden).toBe(true);
    expect($('summary').textContent).toMatch(/^2 cards, 2 due today/);
  });

  it('counts follow grades', async () => {
    await boot();
    loadText(TWO);
    click('start');
    key(' ');
    key('3');
    click('back');
    expect(options()).toEqual(['All cards (4 due)', 'Capitals (1 due)', 'Verbs (3 due)']);
  });

  it('counts respect the new-card limit', async () => {
    await boot();
    loadText(TWO);
    const input = $('new-per-day') as HTMLInputElement;
    input.value = '2';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(options()).toEqual(['All cards (2 due)', 'Capitals (2 due)', 'Verbs (2 due)']);
  });

  it('keeps the selected value when counts change', async () => {
    await boot();
    loadText(TWO);
    pick('Verbs');
    const input = $('new-per-day') as HTMLInputElement;
    input.value = '2';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(($('section') as HTMLSelectElement).value).toBe('Verbs');
    expect($('summary').textContent).toMatch(/^Section "Verbs": 3 cards, 2 due today/);
  });
});

describe('section column in the cards list', () => {
  const rows = () => Array.from(document.querySelectorAll<HTMLElement>('#card-rows tr'));
  const sectionCells = () => rows().map((r) => r.querySelectorAll('td')[5].textContent);
  const SECTIONS = ['Capitals', 'Capitals', 'Verbs', 'Verbs', 'Verbs'];
  const filter = (v: string) => {
    const f = $('card-filter') as HTMLInputElement;
    f.value = v;
    f.dispatchEvent(new Event('input'));
  };

  it('shows the column', async () => {
    await boot();
    loadText(TWO);
    expect($('section-col').hidden).toBe(false);
    expect(sectionCells()).toEqual(SECTIONS);
  });

  it('shows a dash for cards without a section', async () => {
    await boot();
    loadText('Brazil :: Brasília\n# Capitals\nFrance :: Paris\n# Verbs\nser :: to be');
    expect(sectionCells()).toEqual(['—', 'Capitals', 'Verbs']);
  });

  it('is hidden for one section', async () => {
    await boot();
    click('load');
    expect($('section-col').hidden).toBe(true);
    expect(rows().length).toBeGreaterThan(0);
    for (const r of rows()) expect(r.querySelectorAll('td').length).toBe(6);
  });

  it('ignores the Study choice', async () => {
    await boot();
    loadText(TWO);
    pick('Verbs');
    expect(rows().length).toBe(5);
    expect(sectionCells()).toEqual(SECTIONS);
  });

  it('follows Load', async () => {
    await boot();
    loadText(TWO);
    loadText(TWO.replace('# Capitals\n', ''));
    expect($('section-col').hidden).toBe(true);
    for (const r of rows()) expect(r.querySelectorAll('td').length).toBe(6);
  });

  it('filter still matches only front and back', async () => {
    await boot();
    loadText(TWO);
    filter('ser');
    expect(sectionCells()).toEqual(['Verbs']);
    filter('Verbs');
    expect(rows().length).toBe(0);
  });
});
