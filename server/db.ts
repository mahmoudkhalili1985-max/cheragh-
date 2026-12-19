import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), "data");
mkdirSync(join(DATA_DIR, "uploads"), { recursive: true });

export const db = new Database(join(DATA_DIR, "cheragh.db"));
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL UNIQUE,
  first_name TEXT DEFAULT '',
  last_name TEXT DEFAULT '',
  is_admin INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS otp_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL,
  code TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER DEFAULT 0,
  used INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT DEFAULT '',
  description TEXT DEFAULT '',
  cover TEXT DEFAULT '',
  category TEXT DEFAULT 'event',
  starts_at TEXT NOT NULL,
  duration_minutes INTEGER DEFAULT 120,
  location_name TEXT DEFAULT '',
  latitude REAL,
  longitude REAL,
  is_online INTEGER DEFAULT 0,
  online_link TEXT DEFAULT '',
  capacity INTEGER NOT NULL DEFAULT 30,
  price INTEGER NOT NULL DEFAULT 0,
  speaker TEXT DEFAULT '',
  speaker_bio TEXT DEFAULT '',
  agenda TEXT DEFAULT '[]',
  conditions TEXT DEFAULT '',
  booking_enabled INTEGER DEFAULT 1,
  cancel_deadline_hours INTEGER DEFAULT 24,
  cancel_fee_percent INTEGER DEFAULT 20,
  gallery TEXT DEFAULT '[]',
  video_url TEXT DEFAULT '',
  report TEXT DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT DEFAULT '',
  content TEXT DEFAULT '',
  cover TEXT DEFAULT '',
  category TEXT DEFAULT 'نجوم',
  author TEXT DEFAULT '',
  reading_time INTEGER DEFAULT 5,
  status TEXT DEFAULT 'published',
  views INTEGER DEFAULT 0,
  published_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tracking_code TEXT UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  event_id INTEGER NOT NULL REFERENCES events(id),
  quantity INTEGER NOT NULL,
  unit_price INTEGER NOT NULL,
  total_amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_payment',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  participants TEXT DEFAULT '[]',
  note TEXT DEFAULT '',
  expires_at INTEGER,
  created_at TEXT NOT NULL,
  confirmed_at TEXT
);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reservation_id INTEGER NOT NULL REFERENCES reservations(id),
  authority TEXT NOT NULL UNIQUE,
  gateway TEXT DEFAULT 'mock',
  ref_id TEXT,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  verified_at TEXT
);
CREATE TABLE IF NOT EXISTS cancel_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reservation_id INTEGER NOT NULL REFERENCES reservations(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  reason TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  fee_amount INTEGER NOT NULL DEFAULT 0,
  refund_amount INTEGER NOT NULL DEFAULT 0,
  refund_tracking TEXT DEFAULT '',
  admin_note TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  decided_at TEXT
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT DEFAULT '',
  action TEXT NOT NULL,
  meta TEXT DEFAULT '',
  created_at TEXT NOT NULL
);
`);

// Light, non-destructive schema additions for existing databases.
function ensureColumn(table: string, column: string, ddl: string) {
  const cols = db.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all();
  if (!cols.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
}
ensureColumn("events", "video_views", "video_views INTEGER DEFAULT 0");
ensureColumn("events", "video_likes", "video_likes INTEGER DEFAULT 0");
ensureColumn("reservations", "ticket_token", "ticket_token TEXT DEFAULT ''");
ensureColumn("users", "avatar_planet", "avatar_planet TEXT DEFAULT ''");
ensureColumn("users", "card_number", "card_number TEXT DEFAULT ''");
ensureColumn("users", "sheba", "sheba TEXT DEFAULT ''");
db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_reservations_ticket_token ON reservations(ticket_token) WHERE ticket_token IS NOT NULL AND ticket_token != ''");

export function nowIso() {
  return new Date().toISOString();
}

export function log(actor: string, action: string, meta: unknown = "") {
  db.query("INSERT INTO logs (actor, action, meta, created_at) VALUES (?, ?, ?, ?)").run(
    actor,
    action,
    typeof meta === "string" ? meta : JSON.stringify(meta),
    nowIso(),
  );
}

export function getSetting<T = any>(key: string, fallback: T): T {
  const row = db.query<{ value: string }, [string]>("SELECT value FROM settings WHERE key = ?").get(key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return fallback;
  }
}

export function setSetting(key: string, value: unknown) {
  db.query(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(key, JSON.stringify(value));
}

export function availableSeats(eventId: number): number {
  const ev = db.query<{ capacity: number }, [number]>("SELECT capacity FROM events WHERE id = ?").get(eventId);
  if (!ev) return 0;
  const now = Date.now();
  const row = db
    .query<{ used: number | null }, [number, number]>(
      `SELECT SUM(quantity) AS used FROM reservations
       WHERE event_id = ? AND (status = 'confirmed' OR (status = 'pending_payment' AND expires_at > ?))`,
    )
    .get(eventId, now);
  return Math.max(0, ev.capacity - (row?.used ?? 0));
}

export function expireStaleReservations() {
  const now = Date.now();
  const stale = db
    .query<{ id: number }, [number]>(
      "SELECT id FROM reservations WHERE status = 'pending_payment' AND expires_at IS NOT NULL AND expires_at <= ?",
    )
    .all(now);
  for (const s of stale) {
    db.query("UPDATE reservations SET status = 'expired' WHERE id = ?").run(s.id);
  }
}
