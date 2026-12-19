import { db, nowIso, log, getSetting, setSetting, availableSeats, expireStaleReservations } from "./db";
import { seed } from "./seed";
import { seedArchive } from "./archive";
import { join, extname } from "node:path";
import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import * as XLSX from "xlsx";
import QRCode from "qrcode";

seed();
seedArchive();

const PORT = Number(process.env.PORT || 5173);
const DIST = join(process.cwd(), "dist");
const UPLOADS = join(process.cwd(), "data", "uploads");
mkdirSync(UPLOADS, { recursive: true });

type Ctx = {
  req: Request;
  url: URL;
  params: Record<string, string>;
  user: any | null;
};

function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}
function fail(message: string, status = 400) {
  return json({ ok: false, error: message }, status);
}
function ok(data: unknown = {}) {
  return json({ ok: true, ...(typeof data === "object" && data !== null ? data : { data }) });
}

function parseCookies(req: Request): Record<string, string> {
  const out: Record<string, string> = {};
  const raw = req.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function currentUser(req: Request): any | null {
  const token = parseCookies(req)["sid"];
  if (!token) return null;
  const sess = db
    .query<{ user_id: number; expires_at: number }, [string]>("SELECT user_id, expires_at FROM sessions WHERE token = ?")
    .get(token);
  if (!sess || sess.expires_at < Date.now()) return null;
  return db.query<any, [number]>("SELECT id, phone, first_name, last_name, is_admin, created_at, avatar_planet, card_number, sheba FROM users WHERE id = ?").get(sess.user_id);
}

function requireUser(ctx: Ctx) {
  if (!ctx.user) throw new HttpError("برای ادامه ابتدا وارد حساب کاربری شوید.", 401);
  return ctx.user;
}
function requireAdmin(ctx: Ctx) {
  const u = requireUser(ctx);
  if (!u.is_admin) throw new HttpError("دسترسی مدیر لازم است.", 403);
  return u;
}
class HttpError extends Error {
  status: number;
  constructor(msg: string, status = 400) {
    super(msg);
    this.status = status;
  }
}
async function body(ctx: Ctx): Promise<any> {
  try {
    return await ctx.req.json();
  } catch {
    return {};
  }
}
const str = (v: unknown, max = 5000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown, def = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : def;
};
const randomCode = (len: number) => Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join("");
const randomToken = (len = 32) => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
};

// simple in-memory rate limiter
const rateBuckets = new Map<string, { count: number; reset: number }>();
function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = rateBuckets.get(key);
  if (!b || b.reset < now) {
    rateBuckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count++;
  return b.count <= limit;
}

const PUBLIC_USER = "id, phone, first_name, last_name, is_admin, created_at, avatar_planet, card_number, sheba";

function trackCode() {
  return "CH-" + randomCode(8);
}

function newTicketToken() {
  let token = randomToken(24);
  while (db.query("SELECT 1 FROM reservations WHERE ticket_token = ?").get(token)) token = randomToken(24);
  return token;
}

function reservationView(r: any) {
  const ev = db.query<any, [number]>("SELECT id, slug, title, cover, starts_at, location_name, is_online, online_link, cancel_deadline_hours, cancel_fee_percent FROM events WHERE id = ?").get(r.event_id);
  const payment = db
    .query<any, [number]>("SELECT id, authority, ref_id, amount, status, gateway, created_at, verified_at FROM payments WHERE reservation_id = ? ORDER BY id DESC LIMIT 1")
    .get(r.id);
  const cancelReq = db
    .query<any, [number]>("SELECT * FROM cancel_requests WHERE reservation_id = ? ORDER BY id DESC LIMIT 1")
    .get(r.id);
  // confirmed reservations get a private ticket token (used for the QR code) on first view
  let ticketToken = r.ticket_token || "";
  if (!ticketToken && r.status === "confirmed") {
    ticketToken = newTicketToken();
    db.query("UPDATE reservations SET ticket_token = ? WHERE id = ?").run(ticketToken, r.id);
  }
  return {
    ...r,
    ticket_token: ticketToken,
    participants: JSON.parse(r.participants || "[]"),
    event: ev,
    payment,
    cancel_request: cancelReq ?? null,
  };
}

function cancelQuote(r: any, ev: any) {
  const now = Date.now();
  const start = new Date(ev.starts_at).getTime();
  const deadline = start - (ev.cancel_deadline_hours ?? 24) * 3600 * 1000;
  const allowed = r.status === "confirmed" && now <= deadline;
  const feePercent = ev.cancel_fee_percent ?? 20;
  const fee = allowed ? Math.round((r.total_amount * feePercent) / 100) : 0;
  return { allowed, deadline: new Date(deadline).toISOString(), feePercent, fee, refund: allowed ? r.total_amount - fee : 0 };
}

type Handler = (ctx: Ctx) => Response | Promise<Response>;
const routes: { method: string; pattern: string; rx: RegExp; keys: string[]; handler: Handler }[] = [];
function route(method: string, pattern: string, handler: Handler) {
  const keys: string[] = [];
  const rx = new RegExp(
    "^" +
      pattern.replace(/:[a-zA-Z]+/g, (m) => {
        keys.push(m.slice(1));
        return "([^/]+)";
      }) +
      "$",
  );
  routes.push({ method, pattern, rx, keys, handler });
}

// ============ AUTH ============
route("POST", "/api/auth/request-otp", async ({ req }) => {
  const b = await body({ req } as Ctx);
  const phone = str(b.phone, 15).replace(/[^0-9]/g, "");
  if (!/^09\d{9}$/.test(phone)) throw new HttpError("شماره موبایل معتبر نیست. نمونه: ۰۹۱۲۱۲۳۴۵۶۷", 400);
  if (!rateLimit(`otp:phone:${phone}:min`, 1, 60_000)) throw new HttpError("لطفاً یک دقیقه صبر کنید و دوباره تلاش کنید.", 429);
  if (!rateLimit(`otp:phone:${phone}:hour`, 5, 3600_000)) throw new HttpError("تعداد درخواست کد بیش از حد مجاز است. بعداً تلاش کنید.", 429);
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`otp:ip:${ip}`, 20, 3600_000)) throw new HttpError("تعداد درخواست‌ها بیش از حد مجاز است.", 429);

  const code = randomCode(5);
  const now = Date.now();
  db.query("UPDATE otp_codes SET used = 1 WHERE phone = ? AND used = 0").run(phone);
  db.query("INSERT INTO otp_codes (phone, code, expires_at, created_at) VALUES (?, ?, ?, ?)").run(phone, code, now + 120_000, now);
  log(phone, "request_otp");
  // MOCK SMS: in production connect an SMS panel here and never return devCode
  return ok({ mock: true, message: "کد تأیید در حالت آزمایشی تولید شد.", devCode: code });
});

route("POST", "/api/auth/verify-otp", async ({ req }) => {
  const b = await body({ req } as Ctx);
  const phone = str(b.phone, 15).replace(/[^0-9]/g, "");
  const code = str(b.code, 10).replace(/[^0-9]/g, "");
  if (!/^09\d{9}$/.test(phone)) throw new HttpError("شماره موبایل معتبر نیست.", 400);
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`verify:${phone}`, 10, 10 * 60_000)) throw new HttpError("تلاش‌های ناموفق زیاد است. کمی بعد دوباره تلاش کنید.", 429);
  const otp = db
    .query<any, [string]>("SELECT * FROM otp_codes WHERE phone = ? AND used = 0 ORDER BY id DESC LIMIT 1")
    .get(phone);
  if (!otp) throw new HttpError("کدی برای این شماره ثبت نشده است. دوباره درخواست کد کنید.", 400);
  if (otp.expires_at < Date.now()) throw new HttpError("کد تأیید منقضی شده است. کد جدید بگیرید.", 400);
  if (otp.attempts >= 5) throw new HttpError("تعداد تلاش‌های اشتباه زیاد است. کد جدید بگیرید.", 429);
  if (otp.code !== code) {
    db.query("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?").run(otp.id);
    throw new HttpError("کد تأیید اشتباه است.", 400);
  }
  db.query("UPDATE otp_codes SET used = 1 WHERE id = ?").run(otp.id);
  let user = db.query<any, [string]>("SELECT id, phone, first_name, last_name, is_admin, created_at, avatar_planet, card_number, sheba FROM users WHERE phone = ?").get(phone);
  if (!user) {
    db.query("INSERT INTO users (phone, created_at) VALUES (?, ?)").run(phone, nowIso());
    user = db.query<any, [string]>("SELECT id, phone, first_name, last_name, is_admin, created_at, avatar_planet, card_number, sheba FROM users WHERE phone = ?").get(phone);
    log(phone, "register");
  }
  const token = randomToken(48);
  db.query("INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").run(token, user.id, Date.now() + 30 * 24 * 3600_000, Date.now());
  log(phone, "login");
  use: void ip;
  return json(
    { ok: true, user },
    200,
    { "Set-Cookie": `sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 24 * 3600}` },
  );
});

route("POST", "/api/auth/logout", ({ req }) => {
  const token = parseCookies(req)["sid"];
  if (token) db.query("DELETE FROM sessions WHERE token = ?").run(token);
  return json({ ok: true }, 200, { "Set-Cookie": "sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" });
});

route("GET", "/api/auth/me", (ctx) => ok({ user: ctx.user }));

route("PUT", "/api/auth/profile", async (ctx) => {
  const u = requireUser(ctx);
  const b = await body(ctx);
  const first = str(b.first_name, 60);
  const last = str(b.last_name, 60);
  const avatarPlanet = str(b.avatar_planet, 40);
  const cardNumber = str(b.card_number, 40).replace(/\s+/g, "");
  const sheba = str(b.sheba, 40).replace(/\s+/g, "").toUpperCase();
  db.query("UPDATE users SET first_name = ?, last_name = ?, avatar_planet = ?, card_number = ?, sheba = ? WHERE id = ?").run(first, last, avatarPlanet, cardNumber, sheba, u.id);
  const user = db.query<any, [number]>(`SELECT ${PUBLIC_USER} FROM users WHERE id = ?`).get(u.id);
  return ok({ user });
});

// ============ PUBLIC SITE CONTENT ============
route("GET", "/api/site", () => {
  return ok({
    brand: getSetting("brand", {}),
    home: getSetting("home", {}),
    about: getSetting("about", {}),
    members: getSetting("members", []),
    socials: getSetting("socials", []),
    contact: getSetting("contact", {}),
    cancelPolicy: getSetting("cancelPolicy", {}),
    mockPayments: true,
  });
});

// ============ EVENTS ============
function eventView(e: any) {
  const now = Date.now();
  const start = new Date(e.starts_at).getTime();
  const isPast = start < now;
  return {
    ...e,
    agenda: JSON.parse(e.agenda || "[]"),
    gallery: JSON.parse(e.gallery || "[]"),
    is_online: !!e.is_online,
    booking_enabled: !!e.booking_enabled,
    is_past: isPast,
    available: availableSeats(e.id),
  };
}

route("GET", "/api/events", ({ url }) => {
  expireStaleReservations();
  const type = url.searchParams.get("type") || "upcoming";
  const category = url.searchParams.get("category") || "";
  const nowIsoStr = nowIso();
  let sql = "SELECT * FROM events WHERE 1=1";
  const params: any[] = [];
  if (type === "upcoming") {
    sql += " AND starts_at >= ?";
    params.push(nowIsoStr);
  } else if (type === "past") {
    sql += " AND starts_at < ?";
    params.push(nowIsoStr);
  }
  if (category) {
    sql += " AND category = ?";
    params.push(category);
  }
  sql += type === "past" ? " ORDER BY starts_at DESC" : " ORDER BY starts_at ASC";
  const rows = db.query<any, any[]>(sql).all(...params).map(eventView);
  return ok({ events: rows });
});

route("GET", "/api/events/:slug", ({ params }) => {
  expireStaleReservations();
  const e = db.query<any, [string]>("SELECT * FROM events WHERE slug = ?").get(params.slug);
  if (!e) throw new HttpError("رویداد پیدا نشد.", 404);
  return ok({ event: eventView(e) });
});

// ============ ARTICLES ============
route("GET", "/api/articles", ({ url }) => {
  const q = (url.searchParams.get("q") || "").trim();
  const category = (url.searchParams.get("category") || "").trim();
  let sql = "SELECT id, slug, title, excerpt, cover, category, author, reading_time, views, published_at FROM articles WHERE status = 'published'";
  const params: any[] = [];
  if (q) {
    sql += " AND (title LIKE ? OR excerpt LIKE ? OR content LIKE ? OR author LIKE ?)";
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (category) {
    sql += " AND category = ?";
    params.push(category);
  }
  sql += " ORDER BY published_at DESC";
  const rows = db.query<any, any[]>(sql).all(...params);
  const cats = db
    .query<{ category: string; c: number }, []>("SELECT category, COUNT(*) AS c FROM articles WHERE status = 'published' GROUP BY category ORDER BY c DESC")
    .all();
  return ok({ articles: rows, categories: cats });
});

route("GET", "/api/articles/:slug", ({ params }) => {
  const a = db.query<any, [string]>("SELECT * FROM articles WHERE slug = ? AND status = 'published'").get(params.slug);
  if (!a) throw new HttpError("مقاله پیدا نشد.", 404);
  db.query("UPDATE articles SET views = views + 1 WHERE id = ?").run(a.id);
  const related = db
    .query<any, [string, number]>(
      "SELECT id, slug, title, excerpt, cover, category, author, reading_time, published_at FROM articles WHERE status = 'published' AND category = ? AND id != ? ORDER BY published_at DESC LIMIT 3",
    )
    .all(a.category, a.id);
  return ok({ article: a, related });
});

// ============ RESERVATIONS & MOCK PAYMENT ============
const RESERVATION_HOLD_MS = 30 * 60 * 1000;

route("POST", "/api/reservations", async (ctx) => {
  const user = requireUser(ctx);
  const b = await body(ctx);
  const eventId = int(b.event_id);
  const qty = int(b.quantity, 1);
  if (qty < 1 || qty > 10) throw new HttpError("تعداد نفرات باید بین ۱ تا ۱۰ باشد.", 400);
  const participants: string[] = Array.isArray(b.participants)
    ? b.participants.slice(0, 10).map((p: unknown) => str(p, 120))
    : [];
  const note = str(b.note, 500);

  const result = db.transaction(() => {
    const now = Date.now();
    // release expired holds first
    const stale = db.query<{ id: number }, [number]>("SELECT id FROM reservations WHERE status = 'pending_payment' AND expires_at IS NOT NULL AND expires_at <= ?").all(now);
    for (const s of stale) db.query("UPDATE reservations SET status = 'expired' WHERE id = ?").run(s.id);

    const ev = db.query<any, [number]>("SELECT * FROM events WHERE id = ?").get(eventId);
    if (!ev) throw new HttpError("رویداد پیدا نشد.", 404);
    if (!ev.booking_enabled || new Date(ev.starts_at).getTime() < now) throw new HttpError("رزرو این رویداد فعال نیست.", 400);
    const available = availableSeats(eventId);
    if (available < qty) throw new HttpError(`ظرفیت کافی نیست. ظرفیت باقی‌مانده: ${available} نفر`, 409);

    const total = ev.price * qty;
    const expires = now + RESERVATION_HOLD_MS;
    const r = db
      .query(
        "INSERT INTO reservations (user_id, event_id, quantity, unit_price, total_amount, status, payment_status, participants, note, expires_at, created_at) VALUES (?, ?, ?, ?, ?, 'pending_payment', 'unpaid', ?, ?, ?, ?)",
      )
      .run(user.id, eventId, qty, ev.price, total, JSON.stringify(participants), note, expires, nowIso());
    const reservationId = Number(r.lastInsertRowid);
    const authority = randomToken(32);
    db.query("INSERT INTO payments (reservation_id, authority, gateway, amount, status, created_at) VALUES (?, ?, 'mock', ?, 'pending', ?)").run(
      reservationId,
      authority,
      total,
      nowIso(),
    );
    return { reservationId, authority, total };
  });

  const res = result.immediate();
  log(user.phone, "create_reservation", res);
  return ok({ reservation_id: res.reservationId, authority: res.authority, total: res.total, payUrl: `/pay/${res.authority}` });
});

route("GET", "/api/reservations/mine", (ctx) => {
  const user = requireUser(ctx);
  expireStaleReservations();
  const rows = db.query<any, [number]>("SELECT * FROM reservations WHERE user_id = ? ORDER BY id DESC").all(user.id);
  return ok({ reservations: rows.map(reservationView) });
});

route("GET", "/api/reservations/:id", (ctx) => {
  const user = requireUser(ctx);
  const id = int(ctx.params.id);
  const r = db.query<any, [number]>("SELECT * FROM reservations WHERE id = ?").get(id);
  if (!r) throw new HttpError("رزرو پیدا نشد.", 404);
  if (r.user_id !== user.id && !user.is_admin) throw new HttpError("دسترسی غیرمجاز.", 403);
  const view = reservationView(r);
  return ok({ reservation: { ...view, cancel_quote: cancelQuote(r, view.event) } });
});

// QR ticket for a paid reservation (shown in the user's account)
route("GET", "/api/reservations/:id/qr", async (ctx) => {
  const user = requireUser(ctx);
  const id = int(ctx.params.id);
  const r = db.query<any, [number]>("SELECT * FROM reservations WHERE id = ?").get(id);
  if (!r) throw new HttpError("رزرو پیدا نشد.", 404);
  if (r.user_id !== user.id && !user.is_admin) throw new HttpError("دسترسی غیرمجاز.", 403);
  if (r.status !== "confirmed") throw new HttpError("بلیط فقط برای رزرو پرداخت‌شده صادر می‌شود.", 400);
  const view = reservationView(r);
  const ticketUrl = `${ctx.url.origin}/ticket/${view.ticket_token}`;
  const u = db.query<any, [number]>("SELECT first_name, last_name, phone FROM users WHERE id = ?").get(r.user_id);
  const buyerName = `${u?.first_name || ""} ${u?.last_name || ""}`.trim();
  const participants: string[] = (Array.isArray(view.participants) ? view.participants : []).map((p: unknown) => String(p || "").trim()).filter(Boolean);
  // When the site is published on a public address, set PUBLIC_URL so the QR opens the ticket page.
  // Otherwise the QR holds readable ticket text, so a phone can show it without any network access.
  const publicUrl = (process.env.PUBLIC_URL || "").trim().replace(/\/+$/, "");
  let content: string;
  if (publicUrl) {
    content = `${publicUrl}/ticket/${view.ticket_token}`;
  } else {
    const lines = [
      "بلیط ورود گروه علمی چراغ",
      "رویداد: " + (view.event?.title || "—"),
      "نام رزروکننده: " + (buyerName || "—"),
      "شماره موبایل: " + (u?.phone || "—"),
      "کد رهگیری: " + (r.tracking_code || "—"),
      "تعداد نفرات: " + r.quantity,
    ];
    if (participants.length) lines.push("شرکت‌کنندگان: " + participants.join("، "));
    else lines.push("بلیط فقط برای خود رزروکننده");
    content = lines.join("\n");
  }
  const svg = await QRCode.toString(content, { type: "svg", margin: 1, width: 360, errorCorrectionLevel: "M" });
  return ok({ url: ticketUrl, content, mode: publicUrl ? "link" : "text", svg: `data:image/svg+xml;base64,${btoa(svg)}` });
});

// Public ticket page data, reached by scanning the QR code
route("GET", "/api/ticket/:token", (ctx) => {
  const token = str(ctx.params.token, 100);
  const r = token ? db.query<any, [string]>("SELECT * FROM reservations WHERE ticket_token = ?").get(token) : null;
  if (!r || r.status !== "confirmed") throw new HttpError("این بلیط معتبر نیست یا لغو شده است.", 404);
  const ev = db.query<any, [number]>("SELECT title, cover, starts_at, location_name, slug FROM events WHERE id = ?").get(r.event_id);
  const u = db.query<any, [number]>("SELECT first_name, last_name, phone FROM users WHERE id = ?").get(r.user_id);
  if (!ev) throw new HttpError("رویداد این بلیط پیدا نشد.", 404);
  let participants: string[] = [];
  try {
    participants = JSON.parse(r.participants || "[]").map((p: unknown) => str(p, 120)).filter(Boolean);
  } catch {
    participants = [];
  }
  return ok({
    ticket: {
      status: r.status,
      tracking_code: r.tracking_code,
      quantity: r.quantity,
      participants,
      buyer_name: `${u?.first_name || ""} ${u?.last_name || ""}`.trim(),
      buyer_phone: u?.phone || "",
      confirmed_at: r.confirmed_at,
      event: ev,
    },
  });
});

route("POST", "/api/reservations/:id/pay", async (ctx) => {
  const user = requireUser(ctx);
  const id = int(ctx.params.id);
  const r = db.query<any, [number]>("SELECT * FROM reservations WHERE id = ?").get(id);
  if (!r || r.user_id !== user.id) throw new HttpError("رزرو پیدا نشد.", 404);
  if (r.status !== "pending_payment") throw new HttpError("این رزرو قابل پرداخت نیست.", 400);
  if ((r.expires_at ?? 0) < Date.now()) {
    db.query("UPDATE reservations SET status = 'expired' WHERE id = ?").run(r.id);
    throw new HttpError("مهلت پرداخت این رزرو به پایان رسیده است. لطفاً دوباره رزرو کنید.", 400);
  }
  const authority = randomToken(32);
  db.query("INSERT INTO payments (reservation_id, authority, gateway, amount, status, created_at) VALUES (?, ?, 'mock', ?, 'pending', ?)").run(
    r.id,
    authority,
    r.total_amount,
    nowIso(),
  );
  return ok({ payUrl: `/pay/${authority}` });
});

route("POST", "/api/reservations/:id/cancel", async (ctx) => {
  const user = requireUser(ctx);
  const id = int(ctx.params.id);
  const b = await body(ctx);
  const reason = str(b.reason, 500);
  const r = db.query<any, [number]>("SELECT * FROM reservations WHERE id = ?").get(id);
  if (!r || r.user_id !== user.id) throw new HttpError("رزرو پیدا نشد.", 404);
  const ev = db.query<any, [number]>("SELECT * FROM events WHERE id = ?").get(r.event_id);
  const existing = db.query<any, [number]>("SELECT * FROM cancel_requests WHERE reservation_id = ? AND status = 'pending'").get(r.id);
  if (existing) throw new HttpError("درخواست لغو این رزرو قبلاً ثبت شده و در انتظار بررسی است.", 400);
  const quote = cancelQuote(r, ev);
  if (r.status === "pending_payment") {
    // unpaid reservation: just cancel immediately
    db.query("UPDATE reservations SET status = 'cancelled' WHERE id = ?").run(r.id);
    log(user.phone, "cancel_unpaid", { reservation: r.id });
    return ok({ instant: true });
  }
  if (!quote.allowed) throw new HttpError("مهلت مجاز لغو این رزرو به پایان رسیده است.", 400);
  db.query(
    "INSERT INTO cancel_requests (reservation_id, user_id, reason, status, fee_amount, refund_amount, created_at) VALUES (?, ?, ?, 'pending', ?, ?, ?)",
  ).run(r.id, user.id, reason, quote.fee, quote.refund, nowIso());
  log(user.phone, "cancel_request", { reservation: r.id, refund: quote.refund });
  return ok({ submitted: true, quote });
});

// Mock gateway: server-side verification placeholder for real Iranian gateway (Zarinpal / Zibal / ...)
route("GET", "/api/pay/:authority", ({ params }) => {
  const p = db.query<any, [string]>("SELECT * FROM payments WHERE authority = ?").get(params.authority);
  if (!p) throw new HttpError("تراکنش پیدا نشد.", 404);
  const r = db.query<any, [number]>("SELECT * FROM reservations WHERE id = ?").get(p.reservation_id);
  const ev = db.query<any, [number]>("SELECT title, starts_at, location_name, slug FROM events WHERE id = ?").get(r.event_id);
  return ok({
    payment: { authority: p.authority, amount: p.amount, status: p.status, ref_id: p.ref_id },
    reservation: { id: r.id, quantity: r.quantity, status: r.status, payment_status: r.payment_status, tracking_code: r.tracking_code },
    event: ev,
  });
});

route("POST", "/api/pay/:authority/callback", async (ctx) => {
  const b = await body(ctx);
  const success = b.result === "success";
  const done = db.transaction(() => {
    const p = db.query<any, [string]>("SELECT * FROM payments WHERE authority = ?").get(ctx.params.authority);
    if (!p) throw new HttpError("تراکنش پیدا نشد.", 404);
    if (p.status === "success") {
      const r0 = db.query<any, [number]>("SELECT * FROM reservations WHERE id = ?").get(p.reservation_id);
      return { already: true, tracking_code: r0.tracking_code, ref_id: p.ref_id };
    }
    if (p.status !== "pending") throw new HttpError("این تراکنش قبلاً بسته شده است.", 400);
    const r = db.query<any, [number]>("SELECT * FROM reservations WHERE id = ?").get(p.reservation_id);
    if (r.status !== "pending_payment") throw new HttpError("رزرو معتبر نیست یا مهلت آن تمام شده است.", 400);
    const now = nowIso();
    if (!success) {
      db.query("UPDATE payments SET status = 'failed', verified_at = ? WHERE id = ?").run(now, p.id);
      db.query("UPDATE reservations SET payment_status = 'failed' WHERE id = ?").run(r.id);
      log("gateway", "payment_failed", { authority: p.authority });
      return { failed: true };
    }
    // server-side verification: confirm amount matches reservation and capacity still held for this reservation
    if (Number(p.amount) !== Number(r.total_amount)) {
      db.query("UPDATE payments SET status = 'failed', verified_at = ? WHERE id = ?").run(now, p.id);
      throw new HttpError("مبلغ تراکنش با سفارش مطابقت ندارد.", 400);
    }
    const refId = "MOCK" + randomCode(12);
    let tracking = trackCode();
    while (db.query("SELECT 1 FROM reservations WHERE tracking_code = ?").get(tracking)) tracking = trackCode();
    const ticketToken = newTicketToken();
    db.query("UPDATE payments SET status = 'success', ref_id = ?, verified_at = ? WHERE id = ?").run(refId, now, p.id);
    db.query("UPDATE reservations SET status = 'confirmed', payment_status = 'paid', tracking_code = ?, confirmed_at = ?, expires_at = NULL, ticket_token = ? WHERE id = ?").run(
      tracking,
      now,
      ticketToken,
      r.id,
    );
    // mark earlier pending/failed attempts as closed
    db.query("UPDATE payments SET status = 'failed' WHERE reservation_id = ? AND id != ? AND status = 'pending'").run(r.id, p.id);
    log("gateway", "payment_success", { reservation: r.id, tracking, amount: r.total_amount });
    return { tracking_code: tracking, ref_id: refId, reservation_id: r.id };
  });
  return ok(done.immediate());
});

// ============ ADMIN ============
route("GET", "/api/admin/stats", (ctx) => {
  requireAdmin(ctx);
  expireStaleReservations();
  const one = (sql: string) => (db.query<any, []>(sql).get()?.v ?? 0) as number;
  return ok({
    events: one("SELECT COUNT(*) AS v FROM events"),
    upcoming: one(`SELECT COUNT(*) AS v FROM events WHERE starts_at >= '${nowIso()}'`),
    users: one("SELECT COUNT(*) AS v FROM users"),
    articles: one("SELECT COUNT(*) AS v FROM articles"),
    reservations: one("SELECT COUNT(*) AS v FROM reservations"),
    confirmed: one("SELECT COUNT(*) AS v FROM reservations WHERE status = 'confirmed'"),
    revenue: one("SELECT COALESCE(SUM(total_amount),0) AS v FROM reservations WHERE status = 'confirmed'"),
    pendingCancels: one("SELECT COUNT(*) AS v FROM cancel_requests WHERE status = 'pending'"),
  });
});

function eventPayload(b: any) {
  const now = nowIso();
  return {
    slug: str(b.slug, 120).replace(/[^a-zA-Z0-9-_]/g, "-") || "event-" + randomCode(6),
    title: str(b.title, 200),
    excerpt: str(b.excerpt, 500),
    description: str(b.description, 8000),
    cover: str(b.cover, 500),
    category: str(b.category, 30) === "tour" ? "tour" : "event",
    starts_at: str(b.starts_at, 40) || now,
    duration_minutes: int(b.duration_minutes, 120),
    location_name: str(b.location_name, 200),
    latitude: b.latitude === "" || b.latitude == null ? null : Number(b.latitude),
    longitude: b.longitude === "" || b.longitude == null ? null : Number(b.longitude),
    is_online: b.is_online ? 1 : 0,
    online_link: str(b.online_link, 500),
    capacity: Math.max(1, int(b.capacity, 30)),
    price: Math.max(0, int(b.price, 0)),
    speaker: str(b.speaker, 120),
    speaker_bio: str(b.speaker_bio, 500),
    agenda: JSON.stringify(Array.isArray(b.agenda) ? b.agenda : []),
    conditions: str(b.conditions, 2000),
    booking_enabled: b.booking_enabled ? 1 : 0,
    cancel_deadline_hours: Math.max(0, int(b.cancel_deadline_hours, 24)),
    cancel_fee_percent: Math.min(100, Math.max(0, int(b.cancel_fee_percent, 20))),
    gallery: JSON.stringify(Array.isArray(b.gallery) ? b.gallery.map((g: unknown) => str(g, 500)).filter(Boolean) : []),
    video_url: str(b.video_url, 500),
    video_views: Math.max(0, int(b.video_views, 0)),
    video_likes: Math.max(0, int(b.video_likes, 0)),
    report: str(b.report, 5000),
  };
}

route("GET", "/api/admin/events", (ctx) => {
  requireAdmin(ctx);
  expireStaleReservations();
  const rows = db.query<any, []>("SELECT * FROM events ORDER BY starts_at DESC").all().map(eventView);
  return ok({ events: rows });
});

route("POST", "/api/admin/events", async (ctx) => {
  const admin = requireAdmin(ctx);
  const p = eventPayload(await body(ctx));
  if (!p.title) throw new HttpError("عنوان رویداد را وارد کنید.", 400);
  const r = db
    .query(
      `INSERT INTO events (slug, title, excerpt, description, cover, category, starts_at, duration_minutes, location_name, latitude, longitude, is_online, online_link, capacity, price, speaker, speaker_bio, agenda, conditions, booking_enabled, cancel_deadline_hours, cancel_fee_percent, gallery, video_url, video_views, video_likes, report, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(p.slug, p.title, p.excerpt, p.description, p.cover, p.category, p.starts_at, p.duration_minutes, p.location_name, p.latitude, p.longitude, p.is_online, p.online_link, p.capacity, p.price, p.speaker, p.speaker_bio, p.agenda, p.conditions, p.booking_enabled, p.cancel_deadline_hours, p.cancel_fee_percent, p.gallery, p.video_url, p.video_views, p.video_likes, p.report, nowIso());
  log(admin.phone, "admin_create_event", { id: r.lastInsertRowid });
  return ok({ id: Number(r.lastInsertRowid) });
});

route("PUT", "/api/admin/events/:id", async (ctx) => {
  const admin = requireAdmin(ctx);
  const id = int(ctx.params.id);
  if (!db.query("SELECT 1 FROM events WHERE id = ?").get(id)) throw new HttpError("رویداد پیدا نشد.", 404);
  const p = eventPayload(await body(ctx));
  if (!p.title) throw new HttpError("عنوان رویداد را وارد کنید.", 400);
  try {
    db.query(
      `UPDATE events SET slug=?, title=?, excerpt=?, description=?, cover=?, category=?, starts_at=?, duration_minutes=?, location_name=?, latitude=?, longitude=?, is_online=?, online_link=?, capacity=?, price=?, speaker=?, speaker_bio=?, agenda=?, conditions=?, booking_enabled=?, cancel_deadline_hours=?, cancel_fee_percent=?, gallery=?, video_url=?, video_views=?, video_likes=?, report=? WHERE id=?`,
    ).run(p.slug, p.title, p.excerpt, p.description, p.cover, p.category, p.starts_at, p.duration_minutes, p.location_name, p.latitude, p.longitude, p.is_online, p.online_link, p.capacity, p.price, p.speaker, p.speaker_bio, p.agenda, p.conditions, p.booking_enabled, p.cancel_deadline_hours, p.cancel_fee_percent, p.gallery, p.video_url, p.video_views, p.video_likes, p.report, id);
  } catch (e: any) {
    throw new HttpError("ذخیره نشد. شاید شناسه (slug) تکراری است.", 400);
  }
  log(admin.phone, "admin_update_event", { id });
  return ok();
});

route("DELETE", "/api/admin/events/:id", (ctx) => {
  const admin = requireAdmin(ctx);
  const id = int(ctx.params.id);
  const used = db.query<{ c: number }, [number]>("SELECT COUNT(*) AS c FROM reservations WHERE event_id = ?").get(id)?.c ?? 0;
  if (used > 0) throw new HttpError("این رویداد رزرو ثبت‌شده دارد و حذف نمی‌شود. می‌توانید رزرو را غیرفعال یا تاریخ آن را تغییر دهید.", 400);
  db.query("DELETE FROM events WHERE id = ?").run(id);
  log(admin.phone, "admin_delete_event", { id });
  return ok();
});

function attendeeRows(eventId: number) {
  const rows = db
    .query<any, [number]>(
      `SELECT r.id, r.tracking_code, r.quantity, r.total_amount, r.status, r.payment_status, r.participants, r.created_at, u.phone, u.first_name, u.last_name, p.ref_id
       FROM reservations r JOIN users u ON u.id = r.user_id
       LEFT JOIN payments p ON p.reservation_id = r.id AND p.status = 'success'
       WHERE r.event_id = ? AND r.status = 'confirmed' ORDER BY r.id ASC`,
    )
    .all(eventId);
  return rows;
}

route("GET", "/api/admin/events/:id/attendees", (ctx) => {
  requireAdmin(ctx);
  const id = int(ctx.params.id);
  return ok({ attendees: attendeeRows(id).map((r) => ({ ...r, participants: JSON.parse(r.participants || "[]") })) });
});

function sendXlsx(filename: string, sheetName: string, data: any[]) {
  const ws = XLSX.utils.json_to_sheet(data);
  ws["!cols"] = Object.keys(data[0] || {}).map(() => ({ wch: 22 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Uint8Array;
  return new Response(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

route("GET", "/api/admin/events/:id/export", (ctx) => {
  requireAdmin(ctx);
  const id = int(ctx.params.id);
  const ev = db.query<any, [number]>("SELECT title FROM events WHERE id = ?").get(id);
  const data = attendeeRows(id).map((r) => ({
    "کد رهگیری": r.tracking_code,
    "نام کاربر": `${r.first_name || ""} ${r.last_name || ""}`.trim(),
    "موبایل": r.phone,
    "تعداد نفرات": r.quantity,
    "مبلغ (تومان)": r.total_amount,
    "وضعیت پرداخت": r.payment_status === "paid" ? "پرداخت‌شده" : r.payment_status,
    "شناسه پرداخت": r.ref_id || "",
    "شرکت‌کنندگان": JSON.parse(r.participants || "[]").join("، "),
    "تاریخ رزرو": r.created_at,
  }));
  return sendXlsx(`event-${id}-attendees.xlsx`, (ev?.title || "attendees").slice(0, 28), data.length ? data : [{ "کد رهگیری": "" }]);
});

route("GET", "/api/admin/users", (ctx) => {
  requireAdmin(ctx);
  const q = (ctx.url.searchParams.get("q") || "").trim();
  const params: any[] = [];
  let sql = "SELECT id, phone, first_name, last_name, is_admin, created_at FROM users WHERE 1=1";
  if (q) {
    sql += " AND (phone LIKE ? OR first_name LIKE ? OR last_name LIKE ?)";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  sql += " ORDER BY id DESC LIMIT 200";
  const users = db.query<any, any[]>(sql).all(...params).map((u) => {
    const agg = db.query<any, [number]>("SELECT COUNT(*) AS c, COALESCE(SUM(CASE WHEN status='confirmed' THEN total_amount ELSE 0 END),0) AS paid FROM reservations WHERE user_id = ?").get(u.id);
    return { ...u, reservations_count: agg?.c ?? 0, paid_total: agg?.paid ?? 0 };
  });
  return ok({ users });
});

route("GET", "/api/admin/users/:id/reservations", (ctx) => {
  requireAdmin(ctx);
  const id = int(ctx.params.id);
  const rows = db.query<any, [number]>("SELECT * FROM reservations WHERE user_id = ? ORDER BY id DESC").all(id);
  return ok({ reservations: rows.map(reservationView) });
});

route("GET", "/api/admin/reservations", (ctx) => {
  requireAdmin(ctx);
  expireStaleReservations();
  const q = (ctx.url.searchParams.get("q") || "").trim();
  const params: any[] = [];
  let sql = `SELECT r.*, u.phone, u.first_name, u.last_name, e.title AS event_title, e.starts_at AS event_starts_at
    FROM reservations r JOIN users u ON u.id = r.user_id JOIN events e ON e.id = r.event_id WHERE 1=1`;
  if (q) {
    sql += " AND (r.tracking_code LIKE ? OR u.phone LIKE ? OR e.title LIKE ?)";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  sql += " ORDER BY r.id DESC LIMIT 300";
  return ok({ reservations: db.query<any, any[]>(sql).all(...params) });
});

route("GET", "/api/admin/payments", (ctx) => {
  requireAdmin(ctx);
  const q = (ctx.url.searchParams.get("q") || "").trim();
  const status = (ctx.url.searchParams.get("status") || "").trim();
  const eventId = (ctx.url.searchParams.get("event_id") || "").trim();
  const params: any[] = [];
  let sql = `SELECT p.*, r.tracking_code, r.status AS reservation_status, r.payment_status, u.phone, e.title AS event_title, r.event_id
    FROM payments p JOIN reservations r ON r.id = p.reservation_id JOIN users u ON u.id = r.user_id JOIN events e ON e.id = r.event_id WHERE 1=1`;
  if (q) {
    sql += " AND (p.ref_id LIKE ? OR p.authority LIKE ? OR r.tracking_code LIKE ? OR u.phone LIKE ?)";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (status) {
    sql += " AND p.status = ?";
    params.push(status);
  }
  if (eventId) {
    sql += " AND r.event_id = ?";
    params.push(Number(eventId));
  }
  sql += " ORDER BY p.id DESC LIMIT 300";
  return ok({ payments: db.query<any, any[]>(sql).all(...params) });
});

route("GET", "/api/admin/export/finance", (ctx) => {
  requireAdmin(ctx);
  const rows = db
    .query<any, []>(
      `SELECT p.*, r.tracking_code, u.phone, e.title AS event_title FROM payments p JOIN reservations r ON r.id = p.reservation_id JOIN users u ON u.id = r.user_id JOIN events e ON e.id = r.event_id ORDER BY p.id DESC`,
    )
    .all();
  const statusFa: Record<string, string> = { success: "موفق", failed: "ناموفق", pending: "در انتظار" };
  const data = rows.map((p) => ({
    "شناسه پرداخت": p.id,
    "کد رهگیری": p.tracking_code || "",
    "رویداد": p.event_title,
    "موبایل کاربر": p.phone,
    "مبلغ (تومان)": p.amount,
    "وضعیت": statusFa[p.status] || p.status,
    "شناسه مرجع بانکی": p.ref_id || "",
    "درگاه": p.gateway === "mock" ? "آزمایشی" : p.gateway,
    "تاریخ": p.created_at,
    "تاریخ تأیید": p.verified_at || "",
  }));
  return sendXlsx("cheragh-finance.xlsx", "Finance", data.length ? data : [{ "شناسه پرداخت": "" }]);
});

route("GET", "/api/admin/articles", (ctx) => {
  requireAdmin(ctx);
  return ok({ articles: db.query<any, []>("SELECT * FROM articles ORDER BY published_at DESC").all() });
});

function articlePayload(b: any) {
  const content = str(b.content, 50000);
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return {
    slug: str(b.slug, 120).replace(/[^a-zA-Z0-9-_]/g, "-") || "article-" + randomCode(6),
    title: str(b.title, 200),
    excerpt: str(b.excerpt, 500),
    content,
    cover: str(b.cover, 500),
    category: str(b.category, 60) || "نجوم",
    author: str(b.author, 100),
    reading_time: Math.max(1, int(b.reading_time, Math.ceil(words / 180) || 3)),
    status: b.status === "draft" ? "draft" : "published",
    published_at: str(b.published_at, 40) || nowIso(),
  };
}

route("POST", "/api/admin/articles", async (ctx) => {
  const admin = requireAdmin(ctx);
  const p = articlePayload(await body(ctx));
  if (!p.title) throw new HttpError("عنوان مقاله را وارد کنید.", 400);
  const r = db
    .query("INSERT INTO articles (slug, title, excerpt, content, cover, category, author, reading_time, status, published_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(p.slug, p.title, p.excerpt, p.content, p.cover, p.category, p.author, p.reading_time, p.status, p.published_at, nowIso());
  log(admin.phone, "admin_create_article", { id: r.lastInsertRowid });
  return ok({ id: Number(r.lastInsertRowid) });
});

route("PUT", "/api/admin/articles/:id", async (ctx) => {
  const admin = requireAdmin(ctx);
  const id = int(ctx.params.id);
  if (!db.query("SELECT 1 FROM articles WHERE id = ?").get(id)) throw new HttpError("مقاله پیدا نشد.", 404);
  const p = articlePayload(await body(ctx));
  if (!p.title) throw new HttpError("عنوان مقاله را وارد کنید.", 400);
  try {
    db.query("UPDATE articles SET slug=?, title=?, excerpt=?, content=?, cover=?, category=?, author=?, reading_time=?, status=?, published_at=? WHERE id=?").run(
      p.slug, p.title, p.excerpt, p.content, p.cover, p.category, p.author, p.reading_time, p.status, p.published_at, id,
    );
  } catch {
    throw new HttpError("ذخیره نشد. شاید شناسه (slug) تکراری است.", 400);
  }
  log(admin.phone, "admin_update_article", { id });
  return ok();
});

route("DELETE", "/api/admin/articles/:id", (ctx) => {
  const admin = requireAdmin(ctx);
  db.query("DELETE FROM articles WHERE id = ?").run(int(ctx.params.id));
  log(admin.phone, "admin_delete_article", { id: ctx.params.id });
  return ok();
});

route("GET", "/api/admin/cancel-requests", (ctx) => {
  requireAdmin(ctx);
  const rows = db
    .query<any, []>(
      `SELECT c.*, r.tracking_code, r.total_amount, r.status AS reservation_status, u.phone, u.first_name, u.last_name, u.card_number, u.sheba, e.title AS event_title, e.starts_at AS event_starts_at
       FROM cancel_requests c JOIN reservations r ON r.id = c.reservation_id JOIN users u ON u.id = c.user_id JOIN events e ON e.id = r.event_id ORDER BY c.id DESC`,
    )
    .all();
  return ok({ requests: rows });
});

route("POST", "/api/admin/cancel-requests/:id/decide", async (ctx) => {
  const admin = requireAdmin(ctx);
  const id = int(ctx.params.id);
  const b = await body(ctx);
  const approve = !!b.approve;
  const note = str(b.admin_note, 500);
  const refundTracking = str(b.refund_tracking, 100) || (approve ? "RF-" + randomCode(8) : "");
  const res = db.transaction(() => {
    const c = db.query<any, [number]>("SELECT * FROM cancel_requests WHERE id = ?").get(id);
    if (!c) throw new HttpError("درخواست پیدا نشد.", 404);
    if (c.status !== "pending") throw new HttpError("این درخواست قبلاً بررسی شده است.", 400);
    const now = nowIso();
    if (approve) {
      db.query("UPDATE cancel_requests SET status = 'approved', admin_note = ?, refund_tracking = ?, decided_at = ? WHERE id = ?").run(note, refundTracking, now, id);
      db.query("UPDATE reservations SET status = 'cancelled', payment_status = ? WHERE id = ?").run(c.refund_amount > 0 ? "refunded" : "cancelled", c.reservation_id);
      log(admin.phone, "cancel_approved", { request: id, refund: c.refund_amount, refundTracking });
    } else {
      db.query("UPDATE cancel_requests SET status = 'rejected', admin_note = ?, decided_at = ? WHERE id = ?").run(note, now, id);
      log(admin.phone, "cancel_rejected", { request: id });
    }
    return { approved: approve, refund_tracking: refundTracking };
  });
  return ok(res.immediate());
});

route("GET", "/api/admin/settings", (ctx) => {
  requireAdmin(ctx);
  return ok({ settings: db.query<any, []>("SELECT key, value FROM settings").all().reduce((acc: any, r: any) => { acc[r.key] = JSON.parse(r.value); return acc; }, {}) });
});

route("PUT", "/api/admin/settings", async (ctx) => {
  const admin = requireAdmin(ctx);
  const b = await body(ctx);
  const allowed = ["brand", "home", "about", "members", "socials", "contact", "cancelPolicy"];
  for (const key of allowed) {
    if (b[key] !== undefined) setSetting(key, b[key]);
  }
  log(admin.phone, "admin_update_settings", Object.keys(b));
  return ok();
});

route("POST", "/api/admin/upload", async (ctx) => {
  const admin = requireAdmin(ctx);
  const form = await ctx.req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError("فایلی ارسال نشده است.", 400);
  if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type)) throw new HttpError("فقط فایل تصویری مجاز است.", 400);
  if (file.size > 4 * 1024 * 1024) throw new HttpError("حجم تصویر باید کمتر از ۴ مگابایت باشد.", 400);
  const extMap: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg" };
  const name = `img-${Date.now()}-${randomCode(6)}.${extMap[file.type] || "png"}`;
  writeFileSync(join(UPLOADS, name), new Uint8Array(await file.arrayBuffer()));
  log(admin.phone, "admin_upload", { name });
  return ok({ url: `/uploads/${name}` });
});

// ============ STATIC FILES & SERVER ============
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

function serveFile(path: string, cache = false, range?: string | null) {
  if (!existsSync(path)) return null;
  const data = readFileSync(path);
  const type = MIME[extname(path).toLowerCase()] || "application/octet-stream";
  const headers: Record<string, string> = {
    "Content-Type": type,
    "Cache-Control": cache ? "public, max-age=86400" : "no-cache",
    "Accept-Ranges": "bytes",
  };
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (m && (m[1] || m[2])) {
      const size = data.byteLength;
      let start = m[1] ? parseInt(m[1], 10) : 0;
      let end = m[2] ? parseInt(m[2], 10) : size - 1;
      if (!m[1] && m[2]) {
        start = Math.max(0, size - parseInt(m[2], 10));
        end = size - 1;
      }
      if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && start < size) {
        end = Math.min(end, size - 1);
        const slice = data.subarray(start, end + 1);
        return new Response(slice, {
          status: 206,
          headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(slice.byteLength) },
        });
      }
    }
  }
  return new Response(data, { headers });
}

const server = Bun.serve({
  port: PORT,
  hostname: "0.0.0.0",
  idleTimeout: 30,
  async fetch(req) {
    const url = new URL(req.url);
    const path = decodeURIComponent(url.pathname);

    if (path.startsWith("/api/") || path === "/api") {
      const ctx: Ctx = { req, url, params: {}, user: currentUser(req) };
      try {
        for (const r of routes) {
          if (r.method !== req.method) continue;
          const m = path.match(r.rx);
          if (!m) continue;
          r.keys.forEach((k, i) => (ctx.params[k] = m[i + 1]));
          return await r.handler(ctx);
        }
        return fail("مسیر پیدا نشد.", 404);
      } catch (e: any) {
        if (e instanceof HttpError) return fail(e.message, e.status);
        console.error("[api error]", path, e);
        return fail("خطای سرور. لطفاً دوباره تلاش کنید.", 500);
      }
    }

    if (path.startsWith("/uploads/")) {
      const name = path.replace("/uploads/", "");
      if (name.includes("..") || name.includes("/") || name.includes("\\")) return new Response("Not found", { status: 404 });
      return serveFile(join(UPLOADS, name), true, req.headers.get("range")) ?? new Response("Not found", { status: 404 });
    }

    // static assets from dist
    const safe = path.replace(/^\.+/, "").replace(/\\/g, "/");
    const filePath = join(DIST, safe === "/" ? "index.html" : safe);
    if (filePath.startsWith(DIST)) {
      const asset = serveFile(filePath, false, req.headers.get("range"));
      if (asset) {
        const res = new Response(asset.body, asset);
        res.headers.set("X-Content-Type-Options", "nosniff");
        res.headers.set("X-Frame-Options", "SAMEORIGIN");
        res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
        return res;
      }
    }
    // SPA fallback
    const index = serveFile(join(DIST, "index.html"));
    if (index) return index;
    return new Response("Frontend not built. Run: bun run build", { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  },
});

console.log(`CHERAGH server running at http://0.0.0.0:${server.port} (LAN: http://192.168.1.7:${server.port})`);





