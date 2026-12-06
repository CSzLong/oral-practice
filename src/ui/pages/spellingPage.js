import { SPELL_FILTERS, SPELL_FILTER_LABELS, TABS } from '../../config/constants.js';
import { countLetters, pickNonRepeatingItem } from '../../domain/practicePicker.js';
import {
  filterSpellingWords,
  formatCycleLabel,
  formatDateTimeShort,
  isNewSpellingWord,
} from '../../domain/spellingCycle.js';
import {
  applyEasyBackspace,
  applyEasyLetter,
  createEasySlots,
  evaluateEasySpelling,
  evaluateHardSpelling,
  findFirstEditableIndex,
} from '../../domain/spellingSession.js';
import { createVirtualKeyboard } from '../components/virtualKeyboard.js';
import { $, clearEl, createEl } from '../dom.js';

export function createSpellingPage({ store, repo }) {
  const cycleInfoEl = $('spell-cycle-info');
  const filterBtn = $('btn-spell-filter');
  const diffBtn = $('btn-spell-diff');
  const cardEl = $('spell-card');
  const emptyTipEl = $('spell-empty-tip');
  const badgeEl = $('spell-word-badge');
  const chineseEl = $('spell-chinese');
  const metaEl = $('spell-meta');
  const easyAreaEl = $('spell-easy-area');
  const hardAreaEl = $('spell-hard-area');
  const hardDisplayEl = $('spell-hard-display');
  const feedbackEl = $('spell-feedback');
  const checkBtn = $('btn-spell-check');
  const nextBtn = $('btn-spell-next');

  const keyboard = createVirtualKeyboard({
    onLetter: pressLetterKey,
    onToggleCase: toggleCase,
    onBackspace: backspaceSpelling,
    onClear: clearSpellingInput,
    onSpace: pressSpaceKey,
  });

  function clearFeedback() {
    feedbackEl.textContent = '';
    feedbackEl.className = 'spell-feedback';
    store.state.spelling.isVerifiedCorrect = false;
  }

  function applyDifficultyLayout() {
    const isEasy = store.state.spelling.difficulty === 'easy';
    easyAreaEl.style.display = isEasy ? 'flex' : 'none';
    hardAreaEl.style.display = isEasy ? 'none' : 'block';
  }

  function renderEasySlots(statusMap = null) {
    clearEl(easyAreaEl);
    const { easyChars, activeSlotIdx } = store.state.spelling;

    easyChars.forEach((slot, idx) => {
      let cls = 'spell-slot';
      if (slot.fixed) {
        cls += ' fixed-char';
      } else {
        if (idx === activeSlotIdx && !statusMap) cls += ' active';
        if (statusMap && statusMap[idx]) cls += ` ${statusMap[idx]}`;
      }

      const slotEl = createEl('div', {
        className: cls,
        text: slot.fixed ? (slot.char === ' ' ? '␣' : slot.char) : slot.char,
        onClick: slot.fixed
          ? null
          : () => {
              store.state.spelling.activeSlotIdx = idx;
              renderEasySlots();
            },
      });
      easyAreaEl.appendChild(slotEl);
    });
  }

  function setupWordInputState(targetText) {
    clearFeedback();
    const { spelling } = store.state;

    if (spelling.difficulty === 'easy') {
      const slots = createEasySlots(targetText);
      const firstEditable = findFirstEditableIndex(slots);
      spelling.easyChars = slots;
      spelling.activeSlotIdx = firstEditable >= 0 ? firstEditable : 0;
      renderEasySlots();
    } else {
      spelling.hardInputText = '';
      hardDisplayEl.className = 'hard-display';
      hardDisplayEl.textContent = '';
    }
  }

  function nextSpellingWord() {
    cycleInfoEl.textContent = formatCycleLabel();
    const allRows = repo.listSpellingWords();
    const candidates = filterSpellingWords(allRows, store.state.spelling.filter, Date.now());

    if (candidates.length === 0) {
      store.state.spelling.currentWord = null;
      cardEl.style.display = 'none';
      keyboard.setVisible(false);
      emptyTipEl.style.display = 'block';
      return;
    }

    cardEl.style.display = 'block';
    keyboard.setVisible(true);
    emptyTipEl.style.display = 'none';

    const picked = pickNonRepeatingItem(candidates, store.state.lastPicked.s);
    store.state.lastPicked.s = picked.id;
    store.state.spelling.currentWord = picked;

    const isNew = isNewSpellingWord(picked.enabled_at, Date.now());
    badgeEl.style.display = 'inline-block';
    badgeEl.className = `badge ${isNew ? 'badge-new' : 'badge-old'}`;
    badgeEl.textContent = isNew ? '新词' : '旧词';

    chineseEl.textContent = picked.note ? picked.note : '（未填写中文释义）';
    metaEl.textContent = `启用时间：${formatDateTimeShort(picked.enabled_at)} · 字母数：${countLetters(picked.text)}`;

    applyDifficultyLayout();
    setupWordInputState(picked.text);
  }

  function ensureActiveWord() {
    cycleInfoEl.textContent = formatCycleLabel();
    const current = store.state.spelling.currentWord;
    if (!current) {
      nextSpellingWord();
      return;
    }
    const allRows = repo.listSpellingWords();
    const stillValid = filterSpellingWords(allRows, store.state.spelling.filter, Date.now())
      .some(row => row.id === current.id);
    if (!stillValid) {
      nextSpellingWord();
    }
  }

  function cycleSpellFilter() {
    const { spelling } = store.state;
    const nextIdx = (SPELL_FILTERS.indexOf(spelling.filter) + 1) % SPELL_FILTERS.length;
    spelling.filter = SPELL_FILTERS[nextIdx];
    filterBtn.textContent = SPELL_FILTER_LABELS[spelling.filter];
    filterBtn.classList.toggle('on', spelling.filter !== 'all');
    nextSpellingWord();
  }

  function toggleSpellDifficulty() {
    const { spelling } = store.state;
    spelling.difficulty = spelling.difficulty === 'easy' ? 'hard' : 'easy';
    diffBtn.textContent = spelling.difficulty === 'easy' ? '模式：简单' : '模式：困难';
    diffBtn.classList.toggle('on', spelling.difficulty === 'hard');
    applyDifficultyLayout();
    if (spelling.currentWord) {
      setupWordInputState(spelling.currentWord.text);
    }
  }

  function toggleCase() {
    const { spelling } = store.state;
    spelling.isUpperCase = !spelling.isUpperCase;
    keyboard.renderLetters(spelling.isUpperCase);
  }

  function pressLetterKey(letter) {
    const { spelling } = store.state;
    if (!spelling.currentWord) return;
    spelling.isVerifiedCorrect = false;

    if (spelling.difficulty === 'easy') {
      const next = applyEasyLetter(spelling.easyChars, spelling.activeSlotIdx, letter);
      spelling.easyChars = next.slots;
      spelling.activeSlotIdx = next.activeIdx;
      renderEasySlots();
    } else {
      spelling.hardInputText += letter;
      hardDisplayEl.className = 'hard-display';
      hardDisplayEl.textContent = spelling.hardInputText;
    }
  }

  function pressSpaceKey() {
    const { spelling } = store.state;
    if (!spelling.currentWord || spelling.difficulty !== 'hard') return;
    spelling.isVerifiedCorrect = false;
    spelling.hardInputText += ' ';
    hardDisplayEl.className = 'hard-display';
    hardDisplayEl.textContent = spelling.hardInputText;
  }

  function backspaceSpelling() {
    const { spelling } = store.state;
    if (!spelling.currentWord) return;
    spelling.isVerifiedCorrect = false;

    if (spelling.difficulty === 'easy') {
      const next = applyEasyBackspace(spelling.easyChars, spelling.activeSlotIdx);
      spelling.easyChars = next.slots;
      spelling.activeSlotIdx = next.activeIdx;
      renderEasySlots();
    } else {
      spelling.hardInputText = spelling.hardInputText.slice(0, -1);
      hardDisplayEl.className = 'hard-display';
      hardDisplayEl.textContent = spelling.hardInputText;
    }
  }

  function clearSpellingInput() {
    const { spelling } = store.state;
    if (!spelling.currentWord) return;
    setupWordInputState(spelling.currentWord.text);
  }

  function checkSpelling() {
    const { spelling } = store.state;
    if (!spelling.currentWord) return;

    if (spelling.difficulty === 'easy') {
      const result = evaluateEasySpelling(spelling.currentWord.text, spelling.easyChars);
      renderEasySlots(result.statusMap);
      if (result.isCorrect) {
        spelling.isVerifiedCorrect = true;
        feedbackEl.className = 'spell-feedback ok';
        feedbackEl.textContent = `拼写正确！✓（${result.target}）`;
      } else {
        spelling.isVerifiedCorrect = false;
        feedbackEl.className = 'spell-feedback err';
        feedbackEl.textContent = `再看看红框字母，正确拼写：${result.target}`;
      }
      return;
    }

    const result = evaluateHardSpelling(spelling.currentWord.text, spelling.hardInputText);
    if (result.isEmpty) {
      spelling.isVerifiedCorrect = false;
      feedbackEl.className = 'spell-feedback err';
      feedbackEl.textContent = '请先用下方字母键拼出单词再检查';
      return;
    }

    if (result.isCorrect) {
      spelling.isVerifiedCorrect = true;
      hardDisplayEl.className = 'hard-display correct';
      feedbackEl.className = 'spell-feedback ok';
      feedbackEl.textContent = `拼写正确！✓（${result.target}）`;
    } else {
      spelling.isVerifiedCorrect = false;
      hardDisplayEl.className = 'hard-display wrong';
      feedbackEl.className = 'spell-feedback err';
      feedbackEl.textContent = `拼写有误，正确拼写：${result.target}`;
    }
  }

  // Physical keyboard support while spelling tab is active
  document.addEventListener('keydown', e => {
    if (store.state.activeTab !== TABS.SPELLING) return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (!store.state.spelling.currentWord) return;

    if (/^[a-zA-Z]$/.test(e.key)) {
      e.preventDefault();
      const ch = store.state.spelling.isUpperCase ? e.key.toUpperCase() : e.key.toLowerCase();
      pressLetterKey(ch);
    } else if (e.key === ' ' && store.state.spelling.difficulty === 'hard') {
      e.preventDefault();
      pressSpaceKey();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      backspaceSpelling();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (store.state.spelling.isVerifiedCorrect) {
        nextSpellingWord();
      } else {
        checkSpelling();
      }
    }
  });

  filterBtn.addEventListener('click', cycleSpellFilter);
  diffBtn.addEventListener('click', toggleSpellDifficulty);
  checkBtn.addEventListener('click', checkSpelling);
  nextBtn.addEventListener('click', nextSpellingWord);

  return {
    nextSpellingWord,
    ensureActiveWord,
  };
}
