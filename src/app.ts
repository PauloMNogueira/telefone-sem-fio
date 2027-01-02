import { addGrade, streak, type Activity } from './activity';
import { deleteCardLine, editCardText, moveState, removeState } from './edit';
import { parseDeck, type Card, type ParseError } from './parser';
import { formatInterval, previewIntervals, todayString, type Grade, type States } from './scheduler';
import {
  loadActivity,
  loadDeckText,
  loadNewPerDay,
  loadShuffle,
  saveShuffle,
  loadSection,
  saveSection,
  loadTypeAnswer,
  saveTypeAnswer,
  loadNewSeen,
  loadStates,
  saveActivity,
  saveDeckText,
  saveNewPerDay,
  saveNewSeen,
  saveStates,
} from './storage';
import { describeCards, matchesFilter } from './overview';
import { orphanedIds, withoutOrphans } from './orphans';
import { forecastDue, forecastLabel } from './forecast';
import { formatNextReview, nextReview, selectToday } from './today';
import { createBackup, parseBackup } from './backup';
import {
  createSession,
  current,
  gradeCurrent,
  hide,
  isRevealed,
  remaining,
  replaceCard,
  reveal as revealSession,
  type Session,
} from './session';
import { checkAnswer } from './answer';
import { shuffle } from './shuffle';
import { cardSections, cardsInSection, sectionNames } from './sections';
import { SAMPLE_DECK } from './sample';
import './style.css';

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found as T;
}

/** In keyboard order: keys 1 to 4. */
const GRADES: Grade[] = ['again', 'hard', 'good', 'easy'];

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/** Wires the page to the DOM. Returns a function that removes the document-level listener. */
export function init(): () => void {
  const deckView = element('deck-view');
  const deckText = element<HTMLTextAreaElement>('deck-text');
  const loadButton = element<HTMLButtonElement>('load');
  const startButton = element<HTMLButtonElement>('start');
  const exportButton = element<HTMLButtonElement>('export');
  const importButton = element<HTMLButtonElement>('import');
  const importFile = element<HTMLInputElement>('import-file');
  const newPerDayInput = element<HTMLInputElement>('new-per-day');
  const shuffleInput = element<HTMLInputElement>('shuffle');
  const typeAnswerInput = element<HTMLInputElement>('type-answer');
  const summary = element('summary');
  const activityLine = element('activity');
  const errorList = element('errors');
  const cardList = element<HTMLDetailsElement>('card-list');
  const cardListTitle = element('card-list').querySelector('summary')!;
  const cardRows = element('card-rows');
  const cardFilter = element<HTMLInputElement>('card-filter');
  const filterEmpty = element('card-filter-empty');

  const listForm = element<HTMLFormElement>('list-edit-form');
  const listTitle = element('list-edit-title');
  const listFront = element<HTMLInputElement>('list-edit-front');
  const listBack = element<HTMLInputElement>('list-edit-back');
  const listError = element('list-edit-error');
  const listCancel = element<HTMLButtonElement>('list-edit-cancel');

  const reviewView = element('review-view');
  const backLink = element<HTMLAnchorElement>('back');
  const cardPanel = element('card');
  const remainingText = element('remaining');
  const front = element('front');
  const answer = element('answer');
  const typed = element<HTMLInputElement>('typed');
  const typedResult = element('typed-result');
  const showButton = element<HTMLButtonElement>('show');
  const gradeButtons = element('grades');
  const completePanel = element('complete');
  const sessionSummary = element('session-summary');
  const nextReviewText = element('next-review');
  const doneButton = element<HTMLButtonElement>('done');
  const undoButton = element<HTMLButtonElement>('undo');
  const editButton = element<HTMLButtonElement>('edit');
  const editForm = element<HTMLFormElement>('edit-form');
  const editFront = element<HTMLInputElement>('edit-front');
  const editBack = element<HTMLInputElement>('edit-back');
  const editError = element('edit-error');
  const editCancel = element<HTMLButtonElement>('edit-cancel');

  let states: States = loadStates();
  let activity: Activity = loadActivity();
  let cards: Card[] = [];
  let session: Session = createSession([]);
  let importNote = '';
  let loadedText: string | null = null;
  let listEditId: string | null = null;
  const history: { session: Session; states: States; newSeen: number; activity: Activity; grade: Grade }[] = [];

  let newPerDay = loadNewPerDay();
  newPerDayInput.value = String(newPerDay);
  let shuffleOn = loadShuffle();
  shuffleInput.checked = shuffleOn;
  let sectionChoice = loadSection();
  let sections = new Map<string, string>();
  const sectionPicker = element('section-picker');
  const sectionSelect = element<HTMLSelectElement>('section');
  let typeAnswerOn = loadTypeAnswer();
  typeAnswerInput.checked = typeAnswerOn;

  function effectiveSection(): string {
    const names = sectionNames(cards, sections);
    return names.length >= 2 && names.includes(sectionChoice) ? sectionChoice : '';
  }

  function studyCards(): Card[] {
    return cardsInSection(cards, sections, effectiveSection());
  }

  function renderSectionPicker(): void {
    const names = sectionNames(cards, sections);
    sectionSelect.innerHTML = '';
    for (const [value, text] of [['', 'All cards'], ...names.map((n) => [n, n])]) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      sectionSelect.appendChild(option);
    }
    sectionSelect.value = effectiveSection();
    sectionPicker.hidden = names.length < 2;
  }

  function renderSectionCounts(): void {
    if (sectionPicker.hidden) return;
    const day = todayString(new Date());
    const seen = loadNewSeen(day);
    for (const option of Array.from(sectionSelect.options)) {
      const r = selectToday(cardsInSection(cards, sections, option.value), states, day, newPerDay, seen);
      const label = option.value === '' ? 'All cards' : option.value;
      option.textContent = `${label} (${r.review.length + r.fresh.length} due)`;
    }
  }

  function selection(): ReturnType<typeof selectToday> {
    const day = todayString(new Date());
    return selectToday(studyCards(), states, day, newPerDay, loadNewSeen(day));
  }

  function renderActivity(): void {
    const today = todayString(new Date());
    const n = activity[today] ?? 0;
    const s = streak(activity, today);
    activityLine.hidden = n === 0 && s === 0;
    activityLine.textContent = `Reviewed today: ${n}.${s >= 2 ? ` Streak: ${plural(s, 'day')}.` : ''}`;
  }

  function renderSummary(): void {
    const { review, fresh, newWaiting } = selection();
    const due = review.length + fresh.length;
    const dirty = loadedText !== null && deckText.value !== loadedText;
    const section = effectiveSection();
    const studied = studyCards();
    const next = due === 0 ? nextReview(studied, states, todayString(new Date())) : null;
    const nextText = next ? ` ${formatNextReview(next, todayString(new Date()))}` : '';
    const waiting = newWaiting > 0 ? ` ${newWaiting} new waiting for later days.` : '';
    summary.textContent =
      `${section !== '' ? `Section "${section}": ` : ''}${plural(studied.length, 'card')}, ${due} due today (${review.length} review, ${fresh.length} new).` +
      `${nextText}${waiting}${importNote}${dirty ? ' Unsaved changes: press Load to use them.' : ''}`;
    startButton.disabled = due === 0 || dirty;
    renderSectionCounts();
    renderActivity();
    renderForecast();
    renderOrphans();
    renderCardList();
  }

  function renderOrphans(): void {
    const box = element('orphans');
    const n = orphanedIds(cards, states).length;
    if (cards.length === 0 || n === 0) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    element('orphans-text').textContent = `Saved schedules for cards no longer in the deck: ${n}.`;
    element<HTMLButtonElement>('forget-orphans').disabled = loadedText !== null && deckText.value !== loadedText;
  }

  function forgetOrphans(): void {
    if (loadedText !== null && deckText.value !== loadedText) return;
    const n = orphanedIds(cards, states).length;
    if (cards.length === 0 || n === 0) return;
    if (!confirm(`Forget ${n} saved schedule(s) for cards no longer in the deck? This cannot be undone.`)) return;
    states = withoutOrphans(cards, states);
    saveStates(states);
    renderSummary();
    deckText.focus();
  }

  function renderForecast(): void {
    const section = document.getElementById('forecast') as HTMLElement;
    const list = document.getElementById('forecast-days') as HTMLElement;
    const f = forecastDue(cards, states, todayString(new Date()));
    const total = f.later + f.days.reduce((n, d) => n + d.count, 0);
    section.hidden = cards.length === 0 || total === 0;
    const items = f.days.map((d, i) => `${forecastLabel(i)}: ${d.count}`);
    items.push(`Later: ${f.later}`);
    list.replaceChildren(
      ...items.map((t) => {
        const li = document.createElement('li');
        li.textContent = t;
        return li;
      }),
    );
  }

  function renderCardList(): void {
    cardList.hidden = cards.length === 0;
    const dirty = loadedText !== null && deckText.value !== loadedText;
    const filtering = cardFilter.value.trim() !== '';
    const shown = describeCards(cards, states, todayString(new Date())).filter((row) =>
      matchesFilter(row, cardFilter.value),
    );
    cardListTitle.textContent = filtering ? `Cards (${shown.length} of ${cards.length})` : `Cards (${cards.length})`;
    filterEmpty.hidden = !(filtering && shown.length === 0);
    const showSection = sectionNames(cards, sections).length >= 2;
    element('section-col').hidden = !showSection;
    cardRows.replaceChildren(
      ...shown.map((row) => {
        const tr = document.createElement('tr');
        tr.dataset.id = row.id;
        for (const text of [String(row.line), row.front, row.back, row.next, row.interval]) {
          const td = document.createElement('td');
          td.textContent = text;
          tr.append(td);
        }
        if (showSection) {
          const td = document.createElement('td');
          td.textContent = sections.get(row.id) || '—';
          tr.append(td);
        }
        const actionCell = document.createElement('td');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'row-edit';
        button.textContent = 'Edit';
        button.disabled = dirty;
        button.setAttribute('aria-label', `Edit line ${row.line}`);
        button.addEventListener('click', () => openListEditor(row.id));
        actionCell.append(button);
        tr.append(actionCell);
        return tr;
      }),
    );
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

  function closeListEditor(): void {
    listForm.hidden = true;
    listError.textContent = '';
    listEditId = null;
  }

  function focusListRow(id: string): void {
    const tr = Array.from(cardRows.querySelectorAll<HTMLElement>('tr')).find((r) => r.dataset.id === id);
    const button = tr?.querySelector<HTMLButtonElement>('button.row-edit');
    if (button && !button.disabled) button.focus();
    else (cardList.hidden ? deckText : cardFilter).focus();
  }

  function cancelListEditor(): void {
    const id = listEditId;
    closeListEditor();
    if (id !== null) focusListRow(id);
  }

  function openListEditor(id: string): void {
    const card = cards.find((c) => c.id === id);
    if (!card) return;
    listEditId = id;
    listTitle.textContent = `Editing line ${card.line}`;
    listFront.value = card.front;
    listBack.value = card.back;
    listError.textContent = '';
    listForm.hidden = false;
    listFront.focus();
  }

  function saveListEdit(): void {
    if (loadedText !== null && deckText.value !== loadedText) {
      listError.textContent = 'The deck has unsaved changes: press Load first.';
      return;
    }
    const card = cards.find((c) => c.id === listEditId);
    if (!card) {
      listError.textContent = 'This card is no longer in the saved deck.';
      return;
    }
    const result = editCardText(loadedText ?? '', card, listFront.value, listBack.value, cards);
    if (!result.ok) {
      listError.textContent = result.error;
      return;
    }
    let finalId = card.id;
    if (result.card.id !== card.id) {
      finalId = result.card.id;
      states = moveState(states, card.id, result.card.id);
      saveStates(states);
      saveDeckText(result.text);
      deckText.value = result.text;
      loadDeck(result.text);
    }
    closeListEditor();
    focusListRow(finalId);
  }

  function deleteListCard(): void {
    if (loadedText !== null && deckText.value !== loadedText) {
      listError.textContent = 'The deck has unsaved changes: press Load first.';
      return;
    }
    const card = cards.find((c) => c.id === listEditId);
    if (!card) {
      listError.textContent = 'This card is no longer in the saved deck.';
      return;
    }
    if (!confirm(`Delete "${card.front} :: ${card.back}"? Its schedule is removed too.`)) return;
    const result = deleteCardLine(loadedText ?? '', card);
    if (!result.ok) {
      listError.textContent = result.error;
      return;
    }
    const index = Array.from(cardRows.querySelectorAll<HTMLElement>('tr')).findIndex(
      (r) => r.dataset.id === card.id,
    );
    states = removeState(states, card.id);
    saveStates(states);
    saveDeckText(result.text);
    deckText.value = result.text;
    loadDeck(result.text);
    const buttons = Array.from(cardRows.querySelectorAll<HTMLButtonElement>('button.row-edit'));
    const target = buttons[Math.max(index, 0)] ?? buttons[buttons.length - 1];
    if (target && !target.disabled) target.focus();
    else (cardList.hidden ? deckText : cardFilter).focus();
  }

  function loadDeck(text: string): void {
    closeListEditor();
    const result = parseDeck(text);
    cards = result.cards;
    loadedText = text;
    sections = cardSections(text, cards);
    renderSectionPicker();
    renderErrors(result.errors);
    renderSummary();
  }

  function showDeckView(): void {
    history.length = 0;
    reviewView.hidden = true;
    deckView.hidden = false;
    renderActivity();
    if (cards.length > 0) renderSummary();
  }

  function startReview(): void {
    const { review, fresh } = selection();
    const ordered = [...review, ...fresh];
    const due = shuffleOn ? shuffle(ordered, Math.random) : ordered;
    if (due.length === 0 || (loadedText !== null && deckText.value !== loadedText)) {
      renderSummary();
      return;
    }
    history.length = 0;
    session = createSession(due);
    deckView.hidden = true;
    reviewView.hidden = false;
    renderCard();
  }

  function renderCard(): void {
    closeEditor();
    undoButton.disabled = history.length === 0;
    const card = current(session);
    cardPanel.hidden = !card;
    completePanel.hidden = Boolean(card);
    if (!card) {
      const counts = { again: 0, hard: 0, good: 0, easy: 0 };
      for (const entry of history) counts[entry.grade]++;
      sessionSummary.textContent =
        `${plural(history.length, 'grade')}: ${counts.again} Again, ${counts.hard} Hard, ` +
        `${counts.good} Good, ${counts.easy} Easy.`;
      const next = nextReview(studyCards(), states, todayString(new Date()));
      nextReviewText.textContent = next ? formatNextReview(next, todayString(new Date())) : '';
      nextReviewText.hidden = next === null;
      doneButton.focus();
      return;
    }

    remainingText.textContent = `${plural(remaining(session), 'card')} remaining`;
    front.textContent = card.front;
    // The back stays out of the page until it is revealed.
    answer.textContent = '';
    answer.hidden = true;
    showButton.hidden = false;
    gradeButtons.hidden = true;
    typed.value = '';
    typed.disabled = false;
    typed.hidden = !typeAnswerOn;
    typedResult.textContent = '';
    typedResult.hidden = true;
    if (typeAnswerOn) typed.focus();
    else showButton.focus();
  }

  function renderTypedResult(back: string): void {
    typedResult.textContent =
      typed.value.trim() === '' ? 'No answer typed.' : checkAnswer(typed.value, back) ? 'Correct.' : 'Not quite.';
    typedResult.hidden = false;
  }

  function reveal(): void {
    const card = current(session);
    if (!card || isRevealed(session)) return;
    session = revealSession(session);
    answer.textContent = card.back;
    answer.hidden = false;
    showButton.hidden = true;
    gradeButtons.hidden = false;
    const previews = previewIntervals(states[card.id], todayString(new Date()));
    for (const button of gradeButtons.querySelectorAll<HTMLButtonElement>('button')) {
      const span = button.querySelector('.interval');
      if (span) span.textContent = formatInterval(previews[button.dataset.grade as Grade]);
    }
    if (typeAnswerOn) {
      typed.disabled = true;
      renderTypedResult(card.back);
      if (document.activeElement === typed) typed.blur();
    }
  }

  function closeEditor(): void {
    editForm.hidden = true;
    editError.textContent = '';
    editButton.hidden = false;
  }

  function openEditor(): void {
    const card = current(session);
    if (!card || !editForm.hidden) return;
    editFront.value = card.front;
    editBack.value = card.back;
    editError.textContent = '';
    editForm.hidden = false;
    editButton.hidden = true;
    editFront.focus();
  }

  function cancelEditor(): void {
    closeEditor();
    if (isRevealed(session)) gradeButtons.querySelector<HTMLButtonElement>('button')?.focus();
    else if (typeAnswerOn) typed.focus();
    else showButton.focus();
  }

  function saveEdit(): void {
    const card = current(session);
    if (!card) return;
    const result = editCardText(loadedText ?? '', card, editFront.value, editBack.value, cards);
    if (!result.ok) {
      editError.textContent = result.error;
      return;
    }
    if (result.card.id !== card.id) {
      saveDeckText(result.text);
      deckText.value = result.text;
      loadDeck(result.text);
      states = moveState(states, card.id, result.card.id);
      saveStates(states);
      session = replaceCard(session, card.id, result.card);
      history.length = 0;
      undoButton.disabled = true;
      front.textContent = result.card.front;
      if (isRevealed(session)) {
        answer.textContent = result.card.back;
        if (typeAnswerOn) renderTypedResult(result.card.back);
      }
    }
    cancelEditor();
  }

  function grade(value: Grade): void {
    const day = todayString(new Date());
    const card = current(session);
    const wasNew = card !== undefined && states[card.id] === undefined;
    const result = gradeCurrent(session, value, states, day);
    if (result.session === session) return;
    const newSeen = loadNewSeen(day);
    history.push({ session, states, newSeen, activity, grade: value });
    if (wasNew) saveNewSeen(day, newSeen + 1);
    session = result.session;
    states = result.states;
    saveStates(states);
    activity = addGrade(activity, day);
    saveActivity(activity);
    renderCard();
  }

  function undo(): void {
    const snapshot = history.pop();
    if (!snapshot) return;
    session = hide(snapshot.session);
    states = snapshot.states;
    saveStates(states);
    saveNewSeen(todayString(new Date()), snapshot.newSeen);
    activity = snapshot.activity;
    saveActivity(activity);
    renderCard();
  }

  function exportBackup(): void {
    const today = todayString(new Date());
    const json = createBackup(loadDeckText() ?? '', states, today, activity);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `flashcards-backup-${today}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function importBackup(file: File): Promise<void> {
    const result = parseBackup(await file.text());
    if (!result.ok) {
      importNote = '';
      summary.textContent = result.error;
      return;
    }
    if (!confirm('Replace your current deck and progress with this backup?')) return;
    states = result.states;
    saveDeckText(result.deckText);
    saveStates(states);
    if (result.activity !== null) {
      activity = result.activity;
      saveActivity(activity);
    }
    deckText.value = result.deckText;
    importNote = ` Backup imported (${plural(Object.keys(states).length, 'state')}, ${result.skipped} skipped).`;
    loadDeck(result.deckText);
    importNote = '';
  }

  loadButton.addEventListener('click', () => {
    importNote = '';
    saveDeckText(deckText.value);
    loadDeck(deckText.value);
  });
  sectionSelect.addEventListener('change', () => {
    sectionChoice = sectionSelect.value;
    saveSection(sectionChoice);
    renderSummary();
  });
  shuffleInput.addEventListener('change', () => {
    shuffleOn = shuffleInput.checked;
    saveShuffle(shuffleOn);
  });
  typeAnswerInput.addEventListener('change', () => {
    typeAnswerOn = typeAnswerInput.checked;
    saveTypeAnswer(typeAnswerOn);
  });
  newPerDayInput.addEventListener('change', () => {
    const entered = newPerDayInput.value.trim() === '' ? NaN : Number(newPerDayInput.value);
    if (Number.isFinite(entered)) newPerDay = Math.min(9999, Math.max(0, Math.floor(entered)));
    newPerDayInput.value = String(newPerDay);
    saveNewPerDay(newPerDay);
    if (cards.length > 0) renderSummary();
  });
  startButton.addEventListener('click', startReview);
  exportButton.addEventListener('click', exportBackup);
  importButton.addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', () => {
    const file = importFile.files?.[0];
    importFile.value = '';
    if (file) void importBackup(file);
  });
  undoButton.addEventListener('click', undo);
  editButton.addEventListener('click', openEditor);
  editCancel.addEventListener('click', cancelEditor);
  editForm.addEventListener('submit', (event) => {
    event.preventDefault();
    saveEdit();
  });
  listCancel.addEventListener('click', cancelListEditor);
  element('list-edit-delete').addEventListener('click', deleteListCard);
  listForm.addEventListener('submit', (event) => {
    event.preventDefault();
    saveListEdit();
  });
  listForm.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') cancelListEditor();
  });
  cardFilter.addEventListener('input', renderCardList);
  element('forget-orphans').addEventListener('click', forgetOrphans);
  deckText.addEventListener('input', () => {
    if (loadedText !== null) renderSummary();
  });
  showButton.addEventListener('click', reveal);
  for (const button of gradeButtons.querySelectorAll('button')) {
    button.addEventListener('click', () => grade(button.dataset.grade as Grade));
  }
  doneButton.addEventListener('click', showDeckView);
  backLink.addEventListener('click', (event) => {
    event.preventDefault();
    showDeckView();
  });

  const onKeydown = (event: KeyboardEvent): void => {
    if (reviewView.hidden) return;
    if (!editForm.hidden) {
      if (event.key === 'Escape') cancelEditor();
      return;
    }
    if (event.target === typed) {
      if (event.key === 'Enter' && !event.repeat) {
        event.preventDefault();
        reveal();
      }
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === 'u' || event.key === 'U') {
      if (!event.repeat) undo();
      return;
    }
    if (!completePanel.hidden) return;

    if (event.key === 'e' || event.key === 'E') {
      event.preventDefault();
      if (!event.repeat) openEditor();
      return;
    }

    if (event.key === ' ') {
      // Stops the page from scrolling and a focused button from also being clicked.
      event.preventDefault();
      if (!event.repeat) reveal();
      return;
    }

    const index = ['1', '2', '3', '4'].indexOf(event.key);
    if (index !== -1 && !event.repeat) grade(GRADES[index]);
  };
  document.addEventListener('keydown', onKeydown);

  const saved = loadDeckText();
  deckText.value = saved ?? SAMPLE_DECK;
  // A returning user sees their counts right away; a new one starts by pressing Load.
  if (saved !== null) loadDeck(saved);
  renderActivity();

  return () => document.removeEventListener('keydown', onKeydown);
}
