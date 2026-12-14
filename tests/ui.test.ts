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
});
