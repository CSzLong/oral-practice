import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { TABLES } from '../src/config/constants.js';
import { DatabaseService } from '../src/db/database.js';
import { PracticeRepository } from '../src/db/repositories.js';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function loadLocalSqlJs() {
  const code = fs.readFileSync(path.join(rootDir, 'sql-wasm.js'), 'utf8');
  const mod = { exports: {} };
  const wrapper = new vm.Script(
    `(function(module, exports, require, __dirname, __filename) {\n${code}\n})`
  );
  wrapper.runInThisContext()(
    mod,
    mod.exports,
    require,
    rootDir,
    path.join(rootDir, 'sql-wasm.js')
  );
  return mod.exports;
}

const initSqlJs = loadLocalSqlJs();

function createMemoryStorage(initialBytes = null) {
  let bytes = initialBytes;
  return {
    async load() {
      return bytes;
    },
    async save(nextBytes) {
      bytes = new Uint8Array(nextBytes);
    },
    getSnapshot() {
      return bytes;
    },
  };
}

function createService(storage) {
  return new DatabaseService({
    sqlFactory: async () => ({
      initFn: initSqlJs,
      base: `${rootDir}/`,
      mode: '测试环境',
    }),
    storage,
  });
}

test('DatabaseService + PracticeRepository CRUD, backup export/import, and schema migration', async () => {
  const storage = createMemoryStorage();
  const dbService = createService(storage);
  await dbService.init();

  const repo = new PracticeRepository(dbService);

  await repo.insertBatch(TABLES.PATTERNS, [{ text: 'I like ___ .', note: '我喜欢……' }]);
  await repo.insertBatch(TABLES.WORDS, [
    { text: 'apple', note: '苹果' },
    { text: 'banana', note: '香蕉' },
  ]);
  await repo.insertBatch(
    TABLES.SPELLING_WORDS,
    [{ text: 'umbrella', note: '雨伞' }],
    1700000000000
  );

  assert.equal(repo.countTable(TABLES.PATTERNS), 1);
  assert.equal(repo.countTable(TABLES.WORDS), 2);

  const spellingRows = repo.listByTable(TABLES.SPELLING_WORDS);
  assert.equal(spellingRows.length, 1);
  assert.equal(spellingRows[0].enabled_at, 1700000000000);

  await repo.updateItem(TABLES.SPELLING_WORDS, spellingRows[0].id, {
    text: 'sunshine',
    note: '阳光',
    enabledAtMs: 1700000005000,
  });
  const updated = repo.listByTable(TABLES.SPELLING_WORDS)[0];
  assert.equal(updated.text, 'sunshine');
  assert.equal(updated.note, '阳光');
  assert.equal(updated.enabled_at, 1700000005000);

  // Backup export & re-import into fresh DatabaseService
  const exported = dbService.exportBytes();
  assert.ok(exported.length > 0);
  assert.ok(storage.getSnapshot().length > 0);

  const dbService2 = createService(createMemoryStorage());
  await dbService2.init();
  const candidate = dbService2.inspectBackupBytes(exported.buffer);
  assert.ok(candidate);
  await dbService2.replaceDatabase(candidate);

  const repo2 = new PracticeRepository(dbService2);
  assert.equal(repo2.listByTable(TABLES.SPELLING_WORDS)[0].text, 'sunshine');

  // Legacy DB without spelling_words table should be auto-migrated
  const SQL = await initSqlJs({ locateFile: f => path.join(rootDir, f) });
  const legacyDb = new SQL.Database();
  legacyDb.run('CREATE TABLE patterns (id INTEGER PRIMARY KEY, text TEXT, note TEXT);');
  legacyDb.run('CREATE TABLE mids (id INTEGER PRIMARY KEY, text TEXT, note TEXT);');
  legacyDb.run('CREATE TABLE words (id INTEGER PRIMARY KEY, text TEXT, note TEXT);');
  const legacyBytes = legacyDb.export();
  legacyDb.close();

  const migratedCandidate = dbService2.inspectBackupBytes(legacyBytes.buffer);
  assert.ok(migratedCandidate);
  await dbService2.replaceDatabase(migratedCandidate);
  assert.equal(repo2.countTable(TABLES.SPELLING_WORDS), 0);

  // Clear all tables
  await repo2.insertBatch(TABLES.WORDS, [{ text: 'cat', note: '猫' }]);
  assert.equal(repo2.countTable(TABLES.WORDS), 1);
  await repo2.clearAllTables();
  assert.equal(repo2.countTable(TABLES.WORDS), 0);
});
