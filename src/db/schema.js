import { TABLES } from '../config/constants.js';

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS patterns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  note TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS mids (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  note TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  note TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS spelling_words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  note TEXT DEFAULT '',
  enabled_at INTEGER NOT NULL
);
`;

export function queryRows(db, sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

export function ensureSchema(db, nowMs = Date.now()) {
  db.run(SCHEMA_SQL);
  const cols = queryRows(db, `PRAGMA table_info(${TABLES.SPELLING_WORDS})`);
  const hasEnabledAt = cols.some(c => c.name === 'enabled_at');
  if (!hasEnabledAt) {
    const safeDefault = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    db.run(
      `ALTER TABLE ${TABLES.SPELLING_WORDS} ADD COLUMN enabled_at INTEGER NOT NULL DEFAULT ${Math.trunc(safeDefault)}`
    );
  }
}

export function validateBackupDatabase(db) {
  const tables = db.exec("SELECT name FROM sqlite_master WHERE type='table'");
  const names = new Set((tables[0]?.values || []).flat());
  return (
    names.has(TABLES.PATTERNS) &&
    names.has(TABLES.MIDS) &&
    names.has(TABLES.WORDS)
  );
}
