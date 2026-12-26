import initSqlJs, { Database, SqlValue } from 'sql.js';
import fs from 'fs';
import path from 'path';
import { CONFIG } from '../config/env.js';

let dbInstance: Database | null = null;

export async function getDb(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }

  const SQL = await initSqlJs();

  if (fs.existsSync(CONFIG.DB_PATH)) {
    const fileBuffer = fs.readFileSync(CONFIG.DB_PATH);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
    const candidatePaths = [
      path.resolve(CONFIG.SERVER_DIR, 'src', 'db', 'schema.sql'),
      path.resolve(CONFIG.SERVER_DIR, 'dist', 'db', 'schema.sql'),
      path.resolve(process.cwd(), 'server', 'src', 'db', 'schema.sql'),
      path.resolve(process.cwd(), 'src', 'db', 'schema.sql')
    ];
    let schemaSql = '';
    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        schemaSql = fs.readFileSync(p, 'utf8');
        break;
      }
    }
    if (schemaSql) {
      dbInstance.run(schemaSql);
      saveDb();
    }
  }

  return dbInstance;
}

export function saveDb(): void {
  if (!dbInstance) return;
  try {
    const data = dbInstance.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(CONFIG.DB_PATH, buffer);
  } catch (error) {
    console.error('Error saving SQLite database to disk:', error);
  }
}

export async function dbQuery<T = Record<string, any>>(sqlText: string, params: SqlValue[] = []): Promise<T[]> {
  const db = await getDb();
  const stmt = db.prepare(sqlText);
  if (params.length > 0) {
    stmt.bind(params);
  }
  
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as unknown as T);
  }
  stmt.free();
  return results;
}

export async function dbQueryOne<T = Record<string, any>>(sqlText: string, params: SqlValue[] = []): Promise<T | null> {
  const results = await dbQuery<T>(sqlText, params);
  return results.length > 0 ? results[0] : null;
}

export async function dbRun(sqlText: string, params: SqlValue[] = []): Promise<{ changes: number }> {
  const db = await getDb();
  db.run(sqlText, params);
  saveDb();
  const changes = db.getRowsModified();
  return { changes };
}
