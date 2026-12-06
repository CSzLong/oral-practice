import { TABLES, assertValidTable } from '../config/constants.js';

export class PracticeRepository {
  constructor(dbService) {
    this.dbService = dbService;
  }

  pickRandom(table, excludeId = null) {
    assertValidTable(table);
    if (excludeId != null) {
      const filtered = this.dbService.query(
        `SELECT id, text, note FROM ${table} WHERE id != ? ORDER BY RANDOM() LIMIT 1`,
        [excludeId]
      );
      if (filtered.length > 0) return filtered[0];
    }
    const fallback = this.dbService.query(
      `SELECT id, text, note FROM ${table} ORDER BY RANDOM() LIMIT 1`
    );
    return fallback[0] || null;
  }

  pickRandomWords(limit = 20) {
    return this.dbService.query(
      `SELECT id, text, note FROM ${TABLES.WORDS} ORDER BY RANDOM() LIMIT ?`,
      [limit]
    );
  }

  countTable(table) {
    assertValidTable(table);
    const rows = this.dbService.query(`SELECT COUNT(*) AS cnt FROM ${table}`);
    return rows[0]?.cnt || 0;
  }

  listByTable(table) {
    assertValidTable(table);
    if (table === TABLES.SPELLING_WORDS) {
      return this.dbService.query(
        `SELECT id, text, note, enabled_at FROM ${TABLES.SPELLING_WORDS} ORDER BY id DESC`
      );
    }
    return this.dbService.query(
      `SELECT id, text, note FROM ${table} ORDER BY id DESC`
    );
  }

  listSpellingWords() {
    return this.dbService.query(
      `SELECT id, text, note, enabled_at FROM ${TABLES.SPELLING_WORDS}`
    );
  }

  async insertBatch(table, items, enabledAtMs = Date.now()) {
    assertValidTable(table);
    if (!items || items.length === 0) return 0;

    this.dbService.transaction(db => {
      if (table === TABLES.SPELLING_WORDS) {
        const safeMs = Number.isFinite(Number(enabledAtMs)) ? Number(enabledAtMs) : Date.now();
        const stmt = db.prepare(
          `INSERT INTO ${TABLES.SPELLING_WORDS} (text, note, enabled_at) VALUES (?, ?, ?)`
        );
        try {
          for (const item of items) {
            stmt.run([item.text, item.note || '', safeMs]);
          }
        } finally {
          stmt.free();
        }
      } else {
        const stmt = db.prepare(`INSERT INTO ${table} (text, note) VALUES (?, ?)`);
        try {
          for (const item of items) {
            stmt.run([item.text, item.note || '']);
          }
        } finally {
          stmt.free();
        }
      }
    });

    await this.dbService.persist();
    return items.length;
  }

  async updateItem(table, id, { text, note = '', enabledAtMs = null }) {
    assertValidTable(table);
    if (table === TABLES.SPELLING_WORDS) {
      const safeMs = Number.isFinite(Number(enabledAtMs)) ? Number(enabledAtMs) : Date.now();
      this.dbService.run(
        `UPDATE ${TABLES.SPELLING_WORDS} SET text = ?, note = ?, enabled_at = ? WHERE id = ?`,
        [text, note, safeMs, id]
      );
    } else {
      this.dbService.run(
        `UPDATE ${table} SET text = ?, note = ? WHERE id = ?`,
        [text, note, id]
      );
    }
    await this.dbService.persist();
  }

  async renewSpellingWord(id, nowMs = Date.now()) {
    this.dbService.run(
      `UPDATE ${TABLES.SPELLING_WORDS} SET enabled_at = ? WHERE id = ?`,
      [nowMs, id]
    );
    await this.dbService.persist();
  }

  async deleteItem(table, id) {
    assertValidTable(table);
    this.dbService.run(`DELETE FROM ${table} WHERE id = ?`, [id]);
    await this.dbService.persist();
  }

  async clearAllTables() {
    this.dbService.transaction(db => {
      db.run(`DELETE FROM ${TABLES.PATTERNS}`);
      db.run(`DELETE FROM ${TABLES.MIDS}`);
      db.run(`DELETE FROM ${TABLES.WORDS}`);
      db.run(`DELETE FROM ${TABLES.SPELLING_WORDS}`);
    });
    await this.dbService.persist();
  }
}
