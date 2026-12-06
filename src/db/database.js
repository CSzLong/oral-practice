import { ensureSchema, queryRows, validateBackupDatabase } from './schema.js';

export class DatabaseService {
  constructor({ sqlFactory, storage }) {
    this.sqlFactory = sqlFactory;
    this.storage = storage;
    this.SQL = null;
    this.db = null;
    this.mode = '本地离线';
    this._persistChain = Promise.resolve();
  }

  async init() {
    const resolved = await this.sqlFactory();
    this.mode = resolved.mode || '本地离线';
    this.SQL = await resolved.initFn({
      locateFile: file => `${resolved.base}${file}`,
    });

    const savedBytes = await this.storage.load();
    if (savedBytes && savedBytes.length > 0) {
      this.db = new this.SQL.Database(new Uint8Array(savedBytes));
      ensureSchema(this.db);
    } else {
      this.db = new this.SQL.Database();
      ensureSchema(this.db);
      await this.persist();
    }

    return { mode: this.mode };
  }

  getDb() {
    if (!this.db) {
      throw new Error('数据库尚未初始化');
    }
    return this.db;
  }

  query(sql, params = []) {
    return queryRows(this.getDb(), sql, params);
  }

  run(sql, params = []) {
    return this.getDb().run(sql, params);
  }

  transaction(fn) {
    const db = this.getDb();
    db.run('BEGIN TRANSACTION');
    try {
      const result = fn(db);
      db.run('COMMIT');
      return result;
    } catch (err) {
      try {
        db.run('ROLLBACK');
      } catch {
        // Ignore rollback error if transaction already closed
      }
      throw err;
    }
  }

  async persist() {
    if (!this.db) return;
    // Serialize IndexedDB writes to prevent out-of-order snapshots
    this._persistChain = this._persistChain.then(async () => {
      if (!this.db) return;
      const binary = this.db.export();
      await this.storage.save(binary);
    });
    return this._persistChain;
  }

  exportBytes() {
    return this.getDb().export();
  }

  inspectBackupBytes(buffer) {
    if (!this.SQL) {
      throw new Error('SQLite 引擎尚未初始化');
    }
    const candidate = new this.SQL.Database(new Uint8Array(buffer));
    if (!validateBackupDatabase(candidate)) {
      candidate.close();
      return null;
    }
    return candidate;
  }

  async replaceDatabase(candidateDb) {
    if (this.db) {
      this.db.close();
    }
    this.db = candidateDb;
    ensureSchema(this.db);
    await this.persist();
  }
}
