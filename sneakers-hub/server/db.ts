import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@shared/schema";
import path from "path";

const sqlite = new Database(path.join(process.cwd(), "sneakers-hub.db"));
export const db = drizzle(sqlite, { schema });

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS sneakers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    sku TEXT,
    colorway TEXT,
    size_eu REAL NOT NULL,
    size_us REAL,
    condition TEXT NOT NULL DEFAULT 'neuf',
    buy_price REAL NOT NULL,
    sell_price REAL,
    status TEXT NOT NULL DEFAULT 'stock',
    buy_date TEXT NOT NULL,
    sell_date TEXT,
    platform TEXT,
    image_url TEXT,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS drops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    colorway TEXT NOT NULL DEFAULT '',
    drop_date TEXT NOT NULL,
    retail_price REAL,
    resell_estimate REAL,
    platform TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'upcoming',
    link TEXT,
    image_url TEXT,
    notes TEXT
  );
`);

// Migration : add missing columns if upgrading from older schema
try { sqlite.exec(`ALTER TABLE sneakers ADD COLUMN sku TEXT`); } catch {}
try { sqlite.exec(`ALTER TABLE sneakers ADD COLUMN size_us REAL`); } catch {}
try { sqlite.exec(`ALTER TABLE sneakers ADD COLUMN condition TEXT NOT NULL DEFAULT 'neuf'`); } catch {}
try { sqlite.exec(`ALTER TABLE sneakers ADD COLUMN sell_date TEXT`); } catch {}
