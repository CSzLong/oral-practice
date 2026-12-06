import { TABLES, TABS } from '../config/constants.js';

export function createAppStore() {
  const state = {
    activeTab: TABS.SENTENCE,
    showNotes: true,
    currentTable: TABLES.PATTERNS,
    editingId: null,
    lastPicked: {
      p: null,
      m: null,
      w: null,
      s: null,
    },
    currentTwenty: [],
    spelling: {
      difficulty: 'easy', // 'easy' | 'hard'
      filter: 'all', // 'all' | 'new' | 'old'
      isUpperCase: false,
      currentWord: null,
      easyChars: [],
      activeSlotIdx: 0,
      hardInputText: '',
      isVerifiedCorrect: false,
    },
  };

  const listeners = new Map();

  function emit(event, payload) {
    const handlers = listeners.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(payload, state);
    }
  }

  function on(event, handler) {
    if (!listeners.has(event)) {
      listeners.set(event, new Set());
    }
    listeners.get(event).add(handler);
    return () => listeners.get(event)?.delete(handler);
  }

  return {
    state,
    on,
    emit,
    resetSelections() {
      state.lastPicked = { p: null, m: null, w: null, s: null };
      state.currentTwenty = [];
      state.spelling.currentWord = null;
      state.spelling.easyChars = [];
      state.spelling.activeSlotIdx = 0;
      state.spelling.hardInputText = '';
      state.spelling.isVerifiedCorrect = false;
      state.editingId = null;
    },
  };
}
