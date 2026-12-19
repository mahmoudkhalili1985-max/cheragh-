import { db, nowIso } from "./db";
import { ARCHIVE_EVENTS } from "./archive-data";

// Adds the archived past events (built from the Telegram channel @cheragh_events)
// once. Existing rows are left alone so admin edits are never overwritten.
export function seedArchive() {
  const sel = db.query<{ id: number }, [string]>("SELECT id FROM events WHERE slug = ?");
  const ins = db.query(
    `INSERT INTO events (slug, title, excerpt, description, cover, category, starts_at, duration_minutes, location_name, latitude, longitude, is_online, online_link, capacity, price, speaker, speaker_bio, agenda, conditions, booking_enabled, cancel_deadline_hours, cancel_fee_percent, gallery, video_url, report, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, 0, '', ?, ?, ?, ?, '[]', ?, 0, 24, 20, ?, ?, ?, ?)`,
  );
  const upd = db.query<unknown, [string, number]>("UPDATE events SET gallery = ? WHERE id = ?");
  const getGallery = db.query<{ id: number; gallery: string | null }, [string]>("SELECT id, gallery FROM events WHERE slug = ?");
  for (const e of ARCHIVE_EVENTS) {
    const existing = getGallery.get(e.slug);
    if (existing) {
      // Append archive photos that are not in the saved gallery yet (e.g. from Instagram).
      let list: string[] = [];
      try {
        list = JSON.parse(existing.gallery || "[]");
      } catch {
        list = [];
      }
      const missing = e.gallery.filter((g) => !list.includes(g));
      if (missing.length) upd.run(JSON.stringify([...list, ...missing]), existing.id);
      continue;
    }
    ins.run(
      e.slug,
      e.title,
      e.excerpt,
      e.description,
      e.cover,
      e.category,
      e.starts_at,
      e.duration_minutes,
      e.location_name,
      e.capacity,
      e.price,
      e.speaker,
      e.speaker_bio,
      e.conditions,
      JSON.stringify(e.gallery),
      e.video_url,
      e.report,
      nowIso(),
    );
  }
}
