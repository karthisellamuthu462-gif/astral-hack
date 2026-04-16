import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve(__dirname, '../../../../data/query_bot.db');

// Ensure data directory exists
import fs from 'fs';
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Compatibility layer: pg-style query function
export async function query(text: string, params?: any[]): Promise<{ rows: any[] }> {
  // Convert $1, $2, ... to ? placeholders
  let idx = 0;
  const sqliteText = text.replace(/\$\d+/g, () => '?');

  // Handle RETURNING clause (SQLite supports it in v3.35+)
  const isSelect = sqliteText.trimStart().toUpperCase().startsWith('SELECT');
  const isInsert = sqliteText.trimStart().toUpperCase().startsWith('INSERT');
  const isUpdate = sqliteText.trimStart().toUpperCase().startsWith('UPDATE');
  const isDelete = sqliteText.trimStart().toUpperCase().startsWith('DELETE');
  const hasReturning = sqliteText.toUpperCase().includes('RETURNING');

  try {
    if (isSelect || hasReturning) {
      const rows = db.prepare(sqliteText).all(...(params || []));
      return { rows };
    } else {
      const info = db.prepare(sqliteText).run(...(params || []));
      return { rows: [{ count: info.changes, lastInsertRowid: info.lastInsertRowid }] };
    }
  } catch (err: any) {
    // Handle some PG-isms that don't exist in SQLite
    if (err.message.includes('no such function: NOW')) {
      const fixed = sqliteText.replace(/NOW\(\)/gi, "datetime('now')");
      if (isSelect || hasReturning) {
        const rows = db.prepare(fixed).all(...(params || []));
        return { rows };
      } else {
        const info = db.prepare(fixed).run(...(params || []));
        return { rows: [{ count: info.changes }] };
      }
    }
    throw err;
  }
}

export async function getClient() {
  return db;
}
