import { parseDeck, type Card, type ParseError } from './parser';
import { isDue, newState, review, todayString, type Grade } from './scheduler';
import { loadDeckText, loadStates, saveDeckText, saveStates } from './storage';
import { SAMPLE_DECK } from './sample';
import './style.css';

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found as T;
}

const deckView = element('deck-view');
const deckText = element<HTMLTextAreaElement>('deck-text');
const loadButton = element<HTMLButtonElement>('load');
const startButton = element<HTMLButtonElement>('start');
const summary = element('summary');
const errorList = element('errors');

const reviewView = element('review-view');
const backLink = element<HTMLAnchorElement>('back');
const cardPanel = element('card');
const remaining = element('remaining');
const front = element('front');
const answer = element('answer');
const showButton = element<HTMLButtonElement>('show');
const gradeButtons = element('grades');
const completePanel = element('complete');
const doneButton = element<HTMLButtonElement>('done');

/** In keyboard order: keys 1 to 4. */
const GRADES: Grade[] = ['again', 'hard', 'good', 'easy'];

const states = loadStates();
let cards: Card[] = [];
let queue: Card[] = [];
/** Cards already put back once in this session after an "Again". */
let requeued = new Set<string>();
let revealed = false;

function dueCards(): Card[] {
  const today = todayString(new Date());
  return cards.filter((card) => isDue(states[card.id], today));
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function renderSummary(): void {
  const due = dueCards().length;
  summary.textContent = `${plural(cards.length, 'card')}, ${due} due today.`;
  startButton.disabled = due === 0;
}

function renderErrors(errors: ParseError[]): void {
  errorList.replaceChildren(
    ...errors.map(({ line, message }) => {
      const item = document.createElement('li');
      item.textContent = `Line ${line}: ${message}`;
      return item;
    }),
  );
}

function loadDeck(text: string): void {
  const result = parseDeck(text);
  cards = result.cards;
  renderErrors(result.errors);
  renderSummary();
}

function showDeckView(): void {
  reviewView.hidden = true;
  deckView.hidden = false;
  // Before the first Load there is nothing to count; after a session there is.
  if (cards.length > 0) renderSummary();
}

function startReview(): void {
  queue = dueCards();
  if (queue.length === 0) {
    renderSummary();
    return;
  }
  requeued = new Set();
  deckView.hidden = true;
  reviewView.hidden = false;
  renderCard();
}

function renderCard(): void {
  const card = queue[0];
  revealed = false;
  cardPanel.hidden = !card;
  completePanel.hidden = Boolean(card);
  if (!card) {
    doneButton.focus();
    return;
  }

  remaining.textContent = `${plural(queue.length, 'card')} remaining`;
  front.textContent = card.front;
  // The back stays out of the page until it is revealed.
  answer.textContent = '';
  answer.hidden = true;
  showButton.hidden = false;
  gradeButtons.hidden = true;
  showButton.focus();
}

function reveal(): void {
  const card = queue[0];
  if (!card || revealed) return;
  revealed = true;
  answer.textContent = card.back;
  answer.hidden = false;
  showButton.hidden = true;
  gradeButtons.hidden = false;
}

function grade(value: Grade): void {
  const card = queue[0];
  if (!card || !revealed) return;

  const today = todayString(new Date());
  states[card.id] = review(states[card.id] ?? newState(today), value, today);
  saveStates(states);

  queue.shift();
  if (value === 'again' && !requeued.has(card.id)) {
    requeued.add(card.id);
    queue.push(card);
  }
  renderCard();
}

loadButton.addEventListener('click', () => {
  saveDeckText(deckText.value);
  loadDeck(deckText.value);
});
startButton.addEventListener('click', startReview);
showButton.addEventListener('click', reveal);
for (const button of gradeButtons.querySelectorAll('button')) {
  button.addEventListener('click', () => grade(button.dataset.grade as Grade));
}
doneButton.addEventListener('click', showDeckView);
backLink.addEventListener('click', (event) => {
  event.preventDefault();
  showDeckView();
});

document.addEventListener('keydown', (event) => {
  if (reviewView.hidden || !completePanel.hidden) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  if (event.key === ' ') {
    // Stops the page from scrolling and a focused button from also being clicked.
    event.preventDefault();
    if (!event.repeat) reveal();
    return;
  }

  const index = ['1', '2', '3', '4'].indexOf(event.key);
  if (index !== -1 && !event.repeat) grade(GRADES[index]);
});

const saved = loadDeckText();
deckText.value = saved ?? SAMPLE_DECK;
// A returning user sees their counts right away; a new one starts by pressing Load.
if (saved !== null) loadDeck(saved);
