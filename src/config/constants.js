export const TABLES = Object.freeze({
  PATTERNS: 'patterns',
  MIDS: 'mids',
  WORDS: 'words',
  SPELLING_WORDS: 'spelling_words',
});

export const VALID_TABLES = new Set(Object.values(TABLES));

export const TABS = Object.freeze({
  SENTENCE: 'p1',
  TWENTY_WORDS: 'p2',
  SPELLING: 'spell',
  MANAGE: 'manage',
});

export const TAB_ORDER = Object.freeze([
  TABS.SENTENCE,
  TABS.TWENTY_WORDS,
  TABS.SPELLING,
  TABS.MANAGE,
]);

export const SPELL_FILTERS = Object.freeze(['all', 'new', 'old']);

export const SPELL_FILTER_LABELS = Object.freeze({
  all: '范围：全部',
  new: '范围：仅新词',
  old: '范围：仅旧词',
});

export const IDB_CONFIG = Object.freeze({
  NAME: 'OralPracticeSqliteIDB',
  STORE: 'sqliteStore',
  KEY: 'practice_db_bytes',
  VERSION: 1,
});

export const SQL_JS_CONFIG = Object.freeze({
  LOCAL_BASE: './',
  CDN_BASE: 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/',
});

export const KEYBOARD_ROWS = Object.freeze({
  ROW_1: ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ROW_2: ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ROW_3: ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
});

export const MANAGE_TABLE_META = Object.freeze({
  [TABLES.PATTERNS]: {
    label: '句式表',
    example: 'I see ___ . | 我看见……',
    formatPrefix: '格式：内容 | 备注(可选)，例如 ',
  },
  [TABLES.MIDS]: {
    label: '连接词表',
    example: 'my | 我的',
    formatPrefix: '格式：内容 | 备注(可选)，例如 ',
  },
  [TABLES.WORDS]: {
    label: '单词表',
    example: 'apple | 苹果',
    formatPrefix: '格式：内容 | 备注(可选)，例如 ',
  },
  [TABLES.SPELLING_WORDS]: {
    label: '拼写词表',
    example: 'umbrella | 雨伞',
    formatPrefix: '格式：英文单词 | 中文释义，例如 ',
  },
});

export function assertValidTable(table) {
  if (!VALID_TABLES.has(table)) {
    throw new Error(`非法表名: ${table}`);
  }
}
