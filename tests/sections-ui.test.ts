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
    expect(options()).toEqual(['All cards', 'Capitals', 'Verbs']);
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
});
