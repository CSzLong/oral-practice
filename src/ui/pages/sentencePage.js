import { TABLES } from '../../config/constants.js';
import { $ } from '../dom.js';

export function createSentencePage({ store, repo, onToggleNotes }) {
  const nextBtn = $('btn-next-sentence');
  const noteToggleBtn = $('btn-note-p1');
  const cardsContainer = $('p1-cards');
  const emptyTipEl = $('p1-empty-tip');
  const statusEl = $('db-status');

  function nextSentence() {
    const { lastPicked } = store.state;
    const p = repo.pickRandom(TABLES.PATTERNS, lastPicked.p);
    const m = repo.pickRandom(TABLES.MIDS, lastPicked.m);
    const w = repo.pickRandom(TABLES.WORDS, lastPicked.w);

    const allEmpty = !p && !m && !w;
    emptyTipEl.style.display = allEmpty ? 'block' : 'none';

    $('p-text').textContent = p ? p.text : '（句式表为空）';
    $('p-note').textContent = p ? p.note : '';

    $('m-text').textContent = m ? m.text : '（连接词表为空）';
    $('m-note').textContent = m ? m.note : '';

    $('w-text').textContent = w ? w.text : '（单词表为空）';
    $('w-note').textContent = w ? w.note : '';

    lastPicked.p = p ? p.id : null;
    lastPicked.m = m ? m.id : null;
    lastPicked.w = w ? w.id : null;
  }

  function syncNotesVisibility(showNotes) {
    noteToggleBtn.textContent = `显示中文备注：${showNotes ? '开' : '关'}`;
    noteToggleBtn.classList.toggle('on', showNotes);
    cardsContainer.classList.toggle('hide-notes', !showNotes);
  }

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function updateOnlineStatus(isOnline) {
    const current = statusEl.textContent;
    if (isOnline) {
      statusEl.textContent = current.replace('离线模式', '在线');
    } else {
      statusEl.textContent = current.replace('在线', '离线模式');
    }
  }

  nextBtn.addEventListener('click', nextSentence);
  noteToggleBtn.addEventListener('click', onToggleNotes);

  return {
    nextSentence,
    syncNotesVisibility,
    setStatus,
    updateOnlineStatus,
  };
}
