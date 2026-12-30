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

describe('type answers', () => {
  const setOn = (on: boolean) => {
    const box = $('type-answer') as HTMLInputElement;
    box.checked = on;
    box.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const typedKey = (k: string) => $('typed').dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  const typeIn = (text: string) => {
    ($('typed') as HTMLInputElement).value = text;
  };
  const start = async () => {
    await boot();
    setOn(true);
    click('load');
    click('start');
  };

  it('is off by default: hidden box, focus on Show', async () => {
    await boot();
    expect(($('type-answer') as HTMLInputElement).checked).toBe(false);
    click('load');
    click('start');
    expect($('typed').hidden).toBe(true);
    expect(document.activeElement).toBe($('show'));
  });

  it('saves the setting and restores it', async () => {
    await boot();
    setOn(true);
    expect(localStorage.getItem('fc.typeAnswer')).toBe('true');
    await boot();
    expect(($('type-answer') as HTMLInputElement).checked).toBe(true);
  });

  it('shows an empty focused box', async () => {
    await start();
    expect($('typed').hidden).toBe(false);
    expect(($('typed') as HTMLInputElement).value).toBe('');
    expect(document.activeElement).toBe($('typed'));
  });

  it('Enter reveals and says Correct.', async () => {
    await start();
    typeIn('paris');
    typedKey('Enter');
    expect($('answer').hidden).toBe(false);
    expect($('answer').textContent).toBe('Paris');
    expect($('typed-result').hidden).toBe(false);
    expect($('typed-result').textContent).toBe('Correct.');
    expect(($('typed') as HTMLInputElement).disabled).toBe(true);
    expect(($('typed') as HTMLInputElement).value).toBe('paris');
  });

  it('says Not quite. and No answer typed.', async () => {
    await start();
    typeIn('Lyon');
    typedKey('Enter');
    expect($('typed-result').textContent).toBe('Not quite.');
    key('3');
    click('show');
    expect($('typed-result').textContent).toBe('No answer typed.');
  });

  it('keys in the box are not shortcuts', async () => {
    await start();
    const before = $('remaining').textContent;
    for (const k of [' ', 'e', 'u', '3']) typedKey(k);
    expect($('answer').hidden).toBe(true);
    expect($('edit-form').hidden).toBe(true);
    expect($('remaining').textContent).toBe(before);
  });

  it('1-4 grade after Enter', async () => {
    await start();
    typeIn('Paris');
    typedKey('Enter');
    expect(document.activeElement).not.toBe($('typed'));
    key('3');
    expect($('front').textContent).not.toBe('France');
    const box = $('typed') as HTMLInputElement;
    expect(box.value).toBe('');
    expect(box.disabled).toBe(false);
    expect(document.activeElement).toBe(box);
    expect($('typed-result').hidden).toBe(true);
  });

  it('Undo restores an empty enabled box', async () => {
    await start();
    typeIn('Paris');
    typedKey('Enter');
    key('3');
    key('u');
    const box = $('typed') as HTMLInputElement;
    expect($('front').textContent).toBe('France');
    expect(box.value).toBe('');
    expect(box.disabled).toBe(false);
    expect($('typed-result').hidden).toBe(true);
  });

  it('behaves as before when unticked', async () => {
    await boot();
    setOn(true);
    setOn(false);
    click('load');
    click('start');
    expect($('typed').hidden).toBe(true);
    expect(document.activeElement).toBe($('show'));
    key(' ');
    expect($('answer').hidden).toBe(false);
    expect($('typed-result').hidden).toBe(true);
  });
});
