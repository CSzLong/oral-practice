import { TABLES } from '../../config/constants.js';
import { $, clearEl, createEl } from '../dom.js';

export function createTwentyWordsPage({ store, repo, onToggleNotes }) {
  const gridEl = $('word-grid');
  const emptyTipEl = $('p2-empty-tip');
  const statusEl = $('p2-status');
  const nextBtn = $('btn-next-twenty');
  const noteToggleBtn = $('btn-note-p2');

  function render() {
    clearEl(gridEl);
    const list = store.state.currentTwenty;
    const total = list.length;
    const doneCount = list.filter(x => x.done).length;
    const totalInDb = repo.countTable(TABLES.WORDS);
    const extraHint = totalInDb < 20 ? `（单词表共 ${totalInDb} 词）` : '';
    statusEl.textContent = `点击卡片标记已读：${doneCount} / ${total} ${extraHint}`;

    list.forEach((entry, idx) => {
      const tile = createEl('div', {
        className: `word-tile${entry.done ? ' done' : ''}`,
        onClick: () => {
          entry.done = !entry.done;
          render();
        },
      });

      const num = createEl('span', { className: 'idx', text: String(idx + 1) });
      const check = createEl('span', { className: 'check-mark', text: '✓' });
      const main = createEl('div', { className: 'word-main', text: entry.item.text });
      const note = createEl('div', { className: 'word-note', text: entry.item.note || '' });

      tile.append(num, check, main, note);
      gridEl.appendChild(tile);
    });
  }

  function nextTwentyWords() {
    const rows = repo.pickRandomWords(20);
    if (rows.length === 0) {
      store.state.currentTwenty = [];
      clearEl(gridEl);
      emptyTipEl.style.display = 'block';
      statusEl.textContent = '单词表为空';
      return;
    }

    emptyTipEl.style.display = 'none';
    store.state.currentTwenty = rows.map(item => ({ item, done: false }));
    render();
  }

  function ensureLoaded() {
    if (store.state.currentTwenty.length === 0) {
      nextTwentyWords();
    }
  }

  function syncNotesVisibility(showNotes) {
    noteToggleBtn.textContent = `显示中文备注：${showNotes ? '开' : '关'}`;
    noteToggleBtn.classList.toggle('on', showNotes);
    gridEl.classList.toggle('hide-notes', !showNotes);
  }

  nextBtn.addEventListener('click', nextTwentyWords);
  noteToggleBtn.addEventListener('click', onToggleNotes);

  return {
    nextTwentyWords,
    ensureLoaded,
    syncNotesVisibility,
  };
}
