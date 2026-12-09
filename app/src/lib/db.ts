import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { hashPassword } from "./password";

// All data access goes through this file, so moving to Postgres/Supabase later
// only means replacing these helpers and the SQL in the action files.

const DATA_DIR = path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const g = globalThis as unknown as { __agencyDb?: DatabaseSync };

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS models (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  gender TEXT,
  birth_date TEXT,
  category TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  height_cm INTEGER,
  bust_cm INTEGER,
  waist_cm INTEGER,
  hips_cm INTEGER,
  shoe_size TEXT,
  hair_color TEXT,
  eye_color TEXT,
  phone TEXT,
  email TEXT,
  instagram TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS model_photos (
  id INTEGER PRIMARY KEY,
  model_id INTEGER NOT NULL REFERENCES models(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  is_cover INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT,
  email TEXT,
  phone TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY,
  model_id INTEGER NOT NULL REFERENCES models(id) ON DELETE RESTRICT,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  location TEXT,
  start_at TEXT NOT NULL,
  end_at TEXT NOT NULL,
  rate INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'option',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_bookings_model_time ON bookings(model_id, start_at, end_at);
CREATE INDEX IF NOT EXISTS idx_bookings_start ON bookings(start_at);
CREATE INDEX IF NOT EXISTS idx_photos_model ON model_photos(model_id);
`;

function init(): DatabaseSync {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, "agency.db"));
  db.exec(SCHEMA);
  seed(db);
  return db;
}

export function db(): DatabaseSync {
  return (g.__agencyDb ??= init());
}

export function all<T>(sql: string, ...params: SQLInputValue[]): T[] {
  return db().prepare(sql).all(...params) as T[];
}

export function get<T>(sql: string, ...params: SQLInputValue[]): T | undefined {
  return db().prepare(sql).get(...params) as T | undefined;
}

export function run(sql: string, ...params: SQLInputValue[]) {
  return db().prepare(sql).run(...params);
}

function seed(db: DatabaseSync) {
  const users = db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number };
  if (users.n === 0) {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password) {
      throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local to create the first admin user.");
    }
    db.prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)").run(
      process.env.ADMIN_NAME || "Admin",
      email.toLowerCase(),
      hashPassword(password),
    );
  }

  const models = db.prepare("SELECT COUNT(*) AS n FROM models").get() as { n: number };
  if (models.n > 0) return;

  // Demo data so the app is not empty on first run.
  const m = db.prepare(
    `INSERT INTO models (name, gender, birth_date, category, height_cm, bust_cm, waist_cm, hips_cm, shoe_size, hair_color, eye_color, instagram)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const demoModels: SQLInputValue[][] = [
    ["Alya Putri", "female", "2001-04-12", "Fashion", 175, 82, 61, 89, "39", "Hitam", "Coklat", "@alya.demo"],
    ["Raka Pratama", "male", "1998-09-03", "Commercial", 185, 96, 76, 94, "43", "Hitam", "Hitam", "@raka.demo"],
    ["Nadia Kusuma", "female", "2003-01-27", "Runway", 178, 80, 60, 88, "40", "Coklat", "Coklat", "@nadia.demo"],
    ["Dimas Saputra", "male", "2000-06-18", "Fitness", 180, 100, 78, 95, "42", "Hitam", "Coklat", "@dimas.demo"],
  ];
  for (const row of demoModels) m.run(...row);

  const c = db.prepare("INSERT INTO clients (name, company, email, phone) VALUES (?, ?, ?, ?)");
  c.run("Sarah Wijaya", "Lumina Cosmetics", "sarah@lumina.example", "0812-0000-0001");
  c.run("Budi Hartono", "Urban Threads", "budi@urbanthreads.example", "0812-0000-0002");

  const now = new Date();
  const day = (offset: number, hour: number) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour, 0);
    return toLocalInput(d);
  };
  const b = db.prepare(
    "INSERT INTO bookings (model_id, client_id, title, location, start_at, end_at, rate, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  b.run(1, 1, "Photoshoot kampanye lipstik", "Studio Kemang", day(2, 9), day(2, 17), 7500000, "confirmed");
  b.run(3, 2, "Lookbook koleksi baru", "Senopati", day(4, 10), day(4, 15), 5000000, "option");
  b.run(2, 2, "Video iklan", "Bandung", day(6, 8), day(7, 18), 12000000, "confirmed");
  b.run(4, 1, "Fitting", "Kantor klien", day(-3, 13), day(-3, 15), 1000000, "completed");
}

export function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
