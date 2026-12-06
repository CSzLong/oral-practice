import { TAB_ORDER, TABS } from './config/constants.js';
import { DatabaseService } from './db/database.js';
import { loadDbBytes, saveDbBytes } from './db/idbStore.js';
import { PracticeRepository } from './db/repositories.js';
import { resolveSqlJs } from './db/sqlLoader.js';
import { registerServiceWorker } from './services/swRegister.js';
import { createAppStore } from './state/appStore.js';
import { $ } from './ui/dom.js';
import { createManagePage } from './ui/pages/managePage.js';
import { createSentencePage } from './ui/pages/sentencePage.js';
import { createSpellingPage } from './ui/pages/spellingPage.js';
import { createTwentyWordsPage } from './ui/pages/twentyWordsPage.js';

async function bootstrap() {
  const store = createAppStore();
  const dbService = new DatabaseService({
    sqlFactory: resolveSqlJs,
    storage: {
      load: loadDbBytes,
      save: saveDbBytes,
    },
  });
  const repo = new PracticeRepository(dbService);

  let isDbReady = false;

  const toggleNotes = () => {
    store.state.showNotes = !store.state.showNotes;
    sentencePage.syncNotesVisibility(store.state.showNotes);
    twentyWordsPage.syncNotesVisibility(store.state.showNotes);
  };

  const sentencePage = createSentencePage({
    store,
    repo,
    onToggleNotes: toggleNotes,
  });

  const twentyWordsPage = createTwentyWordsPage({
    store,
    repo,
    onToggleNotes: toggleNotes,
  });

  const spellingPage = createSpellingPage({
    store,
    repo,
  });

  const managePage = createManagePage({
    store,
    dbService,
    repo,
    onDataReset: () => {
      store.resetSelections();
      sentencePage.nextSentence();
      twentyWordsPage.nextTwentyWords();
      spellingPage.nextSpellingWord();
    },
  });

  function showTab(tab) {
    store.state.activeTab = tab;
    for (const id of TAB_ORDER) {
      $(id).classList.toggle('active', id === tab);
      $(`tab-${id}`).classList.toggle('active', id === tab);
    }

    if (!isDbReady) return;

    if (tab === TABS.MANAGE) {
      managePage.onEnterPage();
    } else if (tab === TABS.TWENTY_WORDS) {
      twentyWordsPage.ensureLoaded();
    } else if (tab === TABS.SPELLING) {
      spellingPage.ensureActiveWord();
    }
  }

  for (const id of TAB_ORDER) {
    $(`tab-${id}`).addEventListener('click', () => showTab(id));
  }

  window.addEventListener('online', () => {
    if (isDbReady) sentencePage.updateOnlineStatus(true);
  });
  window.addEventListener('offline', () => {
    if (isDbReady) sentencePage.updateOnlineStatus(false);
  });

  registerServiceWorker();

  try {
    const { mode } = await dbService.init();
    isDbReady = true;
    const netLabel = navigator.onLine ? '在线' : '离线模式';
    sentencePage.setStatus(`已就绪（${netLabel} · ${mode}引擎）`);
    sentencePage.nextSentence();
  } catch (err) {
    sentencePage.setStatus(`题库加载失败：${err.message}`);
  }
}

bootstrap();
