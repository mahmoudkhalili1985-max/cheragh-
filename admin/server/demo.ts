import { db, nowIso, log } from "./db";

/** Seeds realistic demo users, reservations, payments and cancel requests for admin testing. Runs once. */
export function seedDemo() {
  const existing = db.query<{ c: number }, []>("SELECT COUNT(*) AS c FROM reservations").get()?.c ?? 0;
  if (existing > 0) return;

  const events = db.query<any, []>("SELECT * FROM events WHERE starts_at >= ? ORDER BY starts_at ASC").all(nowIso());
  if (events.length === 0) return;

  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
  const randDigits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");

  const people = [
    { phone: "09121110001", first_name: "سارا", last_name: "احمدی" },
    { phone: "09121110002", first_name: "امیر", last_name: "رضایی" },
    { phone: "09121110003", first_name: "نگار", last_name: "موسوی" },
    { phone: "09121110004", first_name: "حسین", last_name: "کریمی" },
    { phone: "09121110005", first_name: "مریم", last_name: "حسینی" },
    { phone: "09121110006", first_name: "علی", last_name: "صادقی" },
  ];
  const userIds: number[] = [];
  for (let i = 0; i < people.length; i++) {
    const p = people[i];
    const r = db
      .query("INSERT INTO users (phone, first_name, last_name, is_admin, created_at) VALUES (?, ?, ?, 0, ?)")
      .run(p.phone, p.first_name, p.last_name, hoursAgo(24 * (30 - i * 3)));
    userIds.push(Number(r.lastInsertRowid));
  }

  // confirmed reservations with successful payments
  const confirmed: { user: number; ev: any; qty: number; names: string[]; hours: number }[] = [
    { user: 0, ev: events[0], qty: 2, names: ["سارا احمدی", "رضا احمدی"], hours: 50 },
    { user: 1, ev: events[0], qty: 1, names: ["امیر رضایی"], hours: 30 },
    { user: 2, ev: events[1] ?? events[0], qty: 3, names: ["نگار موسوی", "پریسا موسوی", "بهرام موسوی"], hours: 20 },
    { user: 3, ev: events[1] ?? events[0], qty: 1, names: ["حسین کریمی"], hours: 8 },
    { user: 4, ev: events[2] ?? events[0], qty: 2, names: ["مریم حسینی", "زهرا حسینی"], hours: 4 },
  ];
  for (const c of confirmed) {
    const total = c.ev.price * c.qty;
    const created = hoursAgo(c.hours);
    const r = db
      .query(
        "INSERT INTO reservations (tracking_code, user_id, event_id, quantity, unit_price, total_amount, status, payment_status, participants, note, created_at, confirmed_at) VALUES (?, ?, ?, ?, ?, ?, 'confirmed', 'paid', ?, '', ?, ?)",
      )
      .run("CH-" + randDigits(8), userIds[c.user], c.ev.id, c.qty, c.ev.price, total, JSON.stringify(c.names), created, created);
    const rid = Number(r.lastInsertRowid);
    if (total > 0) {
      db.query(
        "INSERT INTO payments (reservation_id, authority, gateway, ref_id, amount, status, created_at, verified_at) VALUES (?, ?, 'mock', ?, ?, 'success', ?, ?)",
      ).run(rid, "demo-" + randDigits(16), "MOCK" + randDigits(12), total, created, created);
    }
  }

  // one failed payment attempt for a confirmed reservation (shows history in payments)
  const firstRes = db.query<any, []>("SELECT * FROM reservations ORDER BY id ASC LIMIT 1").get();
  if (firstRes) {
    db.query(
      "INSERT INTO payments (reservation_id, authority, gateway, amount, status, created_at, verified_at) VALUES (?, ?, 'mock', ?, 'failed', ?, ?)",
    ).run(firstRes.id, "demo-" + randDigits(16), firstRes.total_amount, hoursAgo(52), hoursAgo(51.9));
  }

  // one unpaid pending reservation (hold expires soon)
  if (events[3] ?? events[0]) {
    const ev = events[3] ?? events[0];
    db.query(
      "INSERT INTO reservations (user_id, event_id, quantity, unit_price, total_amount, status, payment_status, participants, note, expires_at, created_at) VALUES (?, ?, 1, ?, ?, 'pending_payment', 'unpaid', ?, 'در انتظار پرداخت', ?, ?)",
    ).run(userIds[5], ev.id, ev.price, ev.price, JSON.stringify(["علی صادقی"]), Date.now() + 20 * 60_000, hoursAgo(0.2));
  }

  // pending cancel requests
  const cancelTargets = confirmed.slice(0, 2);
  for (let i = 0; i < cancelTargets.length; i++) {
    const c = cancelTargets[i];
    const res = db
      .query<any, [string]>("SELECT * FROM reservations WHERE tracking_code IS NOT NULL ORDER BY id ASC LIMIT 1 OFFSET ?")
      .get(String(i));
    if (!res) continue;
    const fee = Math.round((res.total_amount * 20) / 100);
    db.query(
      "INSERT INTO cancel_requests (reservation_id, user_id, reason, status, fee_amount, refund_amount, created_at) VALUES (?, ?, ?, 'pending', ?, ?, ?)",
    ).run(res.id, res.user_id, i === 0 ? "به دلیل تغییر برنامه سفر نمی‌توانم شرکت کنم." : "ابتدا اشتباه رزرو کردم و می‌خواهم لغو شود.", fee, res.total_amount - fee, hoursAgo(3 + i * 5));
  }

  // one already-approved cancel request (with refund tracking)
  const approvedTarget = db.query<any, []>("SELECT * FROM reservations ORDER BY id DESC LIMIT 1 OFFSET 3").get();
  if (approvedTarget) {
    const fee = Math.round((approvedTarget.total_amount * 20) / 100);
    db.query(
      "INSERT INTO cancel_requests (reservation_id, user_id, reason, status, fee_amount, refund_amount, refund_tracking, admin_note, created_at, decided_at) VALUES (?, ?, 'عدم امکان حضور', 'approved', ?, ?, ?, 'بازپرداخت انجام شد.', ?, ?)",
    ).run(approvedTarget.id, approvedTarget.user_id, fee, approvedTarget.total_amount - fee, "RF-" + randDigits(8), hoursAgo(40), hoursAgo(36));
    db.query("UPDATE reservations SET status = 'cancelled', payment_status = 'refunded' WHERE id = ?").run(approvedTarget.id);
  }

  log("demo", "seed_demo_data");
}
