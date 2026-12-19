import { useEffect, useState } from "react";
import { api, uploadImage } from "../../lib/api";
import { Alert, StatusBadge } from "../../components/ui";
import { faDateTime, faNum, faPrice, toLocalInput } from "../../lib/format";

const emptyForm = {
  id: 0,
  slug: "",
  title: "",
  excerpt: "",
  description: "",
  cover: "/covers/cover-starparty.svg",
  category: "event",
  starts_at: "",
  duration_minutes: 120,
  location_name: "",
  latitude: "",
  longitude: "",
  is_online: false,
  online_link: "",
  capacity: 30,
  price: 0,
  speaker: "",
  speaker_bio: "",
  agendaText: "",
  conditions: "",
  booking_enabled: true,
  cancel_deadline_hours: 24,
  cancel_fee_percent: 20,
  video_url: "",
  video_views: 0,
  video_likes: 0,
  report: "",
};

export default function EventsAdmin() {
  const [events, setEvents] = useState<any[]>([]);
  const [form, setForm] = useState<any>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [attendees, setAttendees] = useState<{ event: any; rows: any[] } | null>(null);
  const [msg, setMsg] = useState("");

  const load = () => api("/api/admin/events").then((r) => r.ok && setEvents(r.events || []));
  useEffect(() => { load(); }, []);

  const openNew = () => {
    setError("");
    const d = new Date();
    d.setDate(d.getDate() + 7);
    d.setHours(18, 0, 0, 0);
    setForm({ ...emptyForm, starts_at: toLocalInput(d.toISOString()) });
  };

  const openEdit = (ev: any) => {
    setError("");
    setForm({
      ...emptyForm,
      ...ev,
      latitude: ev.latitude ?? "",
      longitude: ev.longitude ?? "",
      is_online: !!ev.is_online,
      booking_enabled: !!ev.booking_enabled,
      starts_at: toLocalInput(ev.starts_at),
      agendaText: (ev.agenda || []).map((a: any) => `${a.time} | ${a.title}`).join("\n"),
    });
  };

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const save = async () => {
    setError("");
    if (!form.title.trim()) { setError("عنوان رویداد را وارد کنید."); return; }
    if (!form.starts_at) { setError("تاریخ و ساعت برگزاری را مشخص کنید."); return; }
    const payload = {
      ...form,
      starts_at: new Date(form.starts_at).toISOString(),
      agenda: form.agendaText
        .split("\n")
        .map((l: string) => l.trim())
        .filter(Boolean)
        .map((l: string) => {
          const [time, ...rest] = l.split("|");
          return { time: (time || "").trim(), title: rest.join("|").trim() };
        }),
    };
    delete payload.agendaText;
    setSaving(true);
    const r = form.id
      ? await api(`/api/admin/events/${form.id}`, { method: "PUT", body: payload })
      : await api("/api/admin/events", { method: "POST", body: payload });
    setSaving(false);
    if (!r.ok) { setError(r.error || "خطا در ذخیره"); return; }
    setMsg(form.id ? "رویداد ویرایش شد." : "رویداد جدید ایجاد شد.");
    setForm(null);
    load();
    setTimeout(() => setMsg(""), 3000);
  };

  const remove = async (ev: any) => {
    if (!confirm(`رویداد «${ev.title}» حذف شود؟`)) return;
    const r = await api(`/api/admin/events/${ev.id}`, { method: "DELETE" });
    if (!r.ok) { alert(r.error); return; }
    load();
  };

  const showAttendees = async (ev: any) => {
    const r = await api(`/api/admin/events/${ev.id}/attendees`);
    if (r.ok) setAttendees({ event: ev, rows: r.attendees || [] });
  };

  const uploadCover = async (file: File | null) => {
    if (!file) return;
    const r = await uploadImage(file);
    if (r.ok && r.url) set("cover", r.url);
    else alert(r.error || "خطا در بارگذاری");
  };

  if (form) {
    return (
      <div className="glass rounded-3xl p-6 md:p-7">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-black text-lg">{form.id ? "ویرایش رویداد" : "ایجاد رویداد جدید"}</h2>
          <button onClick={() => setForm(null)} className="btn-dark !py-2 !px-4 !text-xs">بازگشت</button>
        </div>
        {error && <div className="mb-4"><Alert>{error}</Alert></div>}
        <div className="grid md:grid-cols-2 gap-4">
          <F label="عنوان رویداد *"><input className="field" value={form.title} onChange={(e) => set("title", e.target.value)} /></F>
          <F label="شناسه یکتا (slug) — لاتین"><input className="field" dir="ltr" value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="مثلاً star-night-2" /></F>
          <F label="نوع برنامه">
            <select className="field" value={form.category} onChange={(e) => set("category", e.target.value)}>
              <option value="event">رویداد علمی</option>
              <option value="tour">تور نجومی</option>
            </select>
          </F>
          <F label="تاریخ و ساعت برگزاری *"><input type="datetime-local" className="field" value={form.starts_at} onChange={(e) => set("starts_at", e.target.value)} /></F>
          <F label="مدت برنامه (دقیقه)"><input type="number" className="field" value={form.duration_minutes} onChange={(e) => set("duration_minutes", e.target.value)} /></F>
          <F label="ظرفیت کل (نفر)"><input type="number" className="field" value={form.capacity} onChange={(e) => set("capacity", e.target.value)} /></F>
          <F label="هزینه ثبت‌نام هر نفر (تومان) — صفر یعنی رایگان"><input type="number" className="field" value={form.price} onChange={(e) => set("price", e.target.value)} /></F>
          <F label="نام سخنران / برگزارکننده"><input className="field" value={form.speaker} onChange={(e) => set("speaker", e.target.value)} /></F>
          <F label="معرفی کوتاه سخنران"><input className="field" value={form.speaker_bio} onChange={(e) => set("speaker_bio", e.target.value)} /></F>
          <F label="مکان برگزاری"><input className="field" value={form.location_name} onChange={(e) => set("location_name", e.target.value)} /></F>
          <F label="عرض جغرافیایی (اختیاری)"><input className="field" dir="ltr" value={form.latitude} onChange={(e) => set("latitude", e.target.value)} /></F>
          <F label="طول جغرافیایی (اختیاری)"><input className="field" dir="ltr" value={form.longitude} onChange={(e) => set("longitude", e.target.value)} /></F>
          <F label="مهلت مجاز لغو (ساعت قبل از شروع)"><input type="number" className="field" value={form.cancel_deadline_hours} onChange={(e) => set("cancel_deadline_hours", e.target.value)} /></F>
          <F label="درصد جریمه لغو"><input type="number" className="field" value={form.cancel_fee_percent} onChange={(e) => set("cancel_fee_percent", e.target.value)} /></F>
          <F label="تصویر کاور (آدرس یا بارگذاری)">
            <div className="flex gap-2">
              <input className="field" dir="ltr" value={form.cover} onChange={(e) => set("cover", e.target.value)} />
              <label className="btn-dark !py-2 !px-4 !text-xs cursor-pointer shrink-0">
                بارگذاری
                <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadCover(e.target.files?.[0] || null)} />
              </label>
            </div>
          </F>
          <F label="لینک ویدیو در یوتیوب (اختیاری)"><input className="field" dir="ltr" value={form.video_url} onChange={(e) => set("video_url", e.target.value)} placeholder="https://www.youtube.com/watch?v=..." /></F>
          <F label="تعداد بازدید ویدیو"><input type="number" className="field" value={form.video_views} onChange={(e) => set("video_views", e.target.value)} /></F>
          <F label="تعداد لایک ویدیو"><input type="number" className="field" value={form.video_likes} onChange={(e) => set("video_likes", e.target.value)} /></F>
        </div>
        {form.cover && <img src={form.cover} alt="" className="mt-3 h-28 rounded-xl object-cover" />}

        <div className="grid gap-4 mt-4">
          <F label="معرفی کوتاه (برای کارت رویداد)"><textarea className="field" rows={2} value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} /></F>
          <F label="توضیحات کامل"><textarea className="field" rows={6} value={form.description} onChange={(e) => set("description", e.target.value)} /></F>
          <F label="برنامه و سرفصل‌ها — هر خط: ساعت | عنوان"><textarea className="field" rows={5} dir="rtl" value={form.agendaText} onChange={(e) => set("agendaText", e.target.value)} placeholder={"۱۸:۰۰ | پذیرایی و استقرار\n۱۹:۰۰ | شروع رصد"} /></F>
          <F label="شرایط حضور و رزرو"><textarea className="field" rows={3} value={form.conditions} onChange={(e) => set("conditions", e.target.value)} /></F>
          <F label="گزارش برگزاری (برای آرشیو رویدادهای گذشته)"><textarea className="field" rows={4} value={form.report} onChange={(e) => set("report", e.target.value)} /></F>
        </div>

        <div className="flex flex-wrap gap-5 mt-5">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#f5c56b]" checked={form.is_online} onChange={(e) => set("is_online", e.target.checked)} /> رویداد آنلاین است</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#f5c56b]" checked={form.booking_enabled} onChange={(e) => set("booking_enabled", e.target.checked)} /> رزرو فعال باشد</label>
        </div>
        {form.is_online && <F label="لینک حضور آنلاین"><input className="field" dir="ltr" value={form.online_link} onChange={(e) => set("online_link", e.target.value)} /></F>}

        <div className="flex gap-3 mt-7">
          <button onClick={save} disabled={saving} className="btn-gold">{saving ? "در حال ذخیره..." : "ذخیره رویداد"}</button>
          <button onClick={() => setForm(null)} className="btn-ghost">انصراف</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-black text-lg">مدیریت رویدادها</h2>
        <button onClick={openNew} className="btn-gold !py-2.5 !text-xs">+ ایجاد رویداد جدید</button>
      </div>
      {msg && <Alert type="success">{msg}</Alert>}

      {attendees && (
        <div className="glass rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="font-black text-sm">لیست شرکت‌کنندگان</div>
              <div className="text-xs text-white/55 mt-1">{attendees.event.title}</div>
            </div>
            <div className="flex gap-2">
              <a href={`/api/admin/events/${attendees.event.id}/export`} className="btn-ghost !py-2 !px-4 !text-xs">⬇ خروجی Excel</a>
              <button onClick={() => setAttendees(null)} className="btn-dark !py-2 !px-4 !text-xs">بستن</button>
            </div>
          </div>
          {attendees.rows.length === 0 ? (
            <div className="text-sm text-white/50 py-4">هنوز رزرو تأییدشده‌ای برای این رویداد ثبت نشده است.</div>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-xs text-right">
                <thead className="text-white/45 border-b border-white/10">
                  <tr><th className="py-2.5 pl-3">کد رهگیری</th><th className="py-2.5 px-3">کاربر</th><th className="py-2.5 px-3">موبایل</th><th className="py-2.5 px-3">نفرات</th><th className="py-2.5 px-3">شرکت‌کنندگان</th><th className="py-2.5 px-3">مبلغ</th></tr>
                </thead>
                <tbody>
                  {attendees.rows.map((r) => (
                    <tr key={r.id} className="border-b border-white/5">
                      <td className="py-2.5 pl-3" dir="ltr">{r.tracking_code}</td>
                      <td className="py-2.5 px-3">{`${r.first_name || ""} ${r.last_name || ""}`.trim() || "—"}</td>
                      <td className="py-2.5 px-3" dir="ltr">{r.phone}</td>
                      <td className="py-2.5 px-3">{faNum(r.quantity)}</td>
                      <td className="py-2.5 px-3">{r.participants.filter(Boolean).join("، ") || "—"}</td>
                      <td className="py-2.5 px-3">{faPrice(r.total_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-4">
        {events.map((ev) => (
          <div key={ev.id} className="glass rounded-3xl p-4 flex flex-col md:flex-row gap-4">
            <img src={ev.cover} alt="" className="w-full md:w-36 h-28 rounded-2xl object-cover shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className={`chip ${ev.category === "tour" ? "bg-[#38e8d8]/15 text-[#9ff3ea] border-[#38e8d8]/30" : "bg-[#f5c56b]/15 text-[#ffe3a8] border-[#f5c56b]/30"}`}>{ev.category === "tour" ? "تور نجومی" : "رویداد علمی"}</span>
                {ev.is_past ? <span className="chip bg-white/10 text-white/70 border-white/20">گذشته</span> : <StatusBadge status={ev.booking_enabled ? "confirmed" : "rejected"} />}
                {ev.is_online && <span className="chip bg-sky-400/15 text-sky-300 border-sky-400/30">آنلاین</span>}
                {ev.video_url && <span className="chip bg-red-500/15 text-red-300 border-red-400/30">▶ ویدیو</span>}
              </div>
              <div className="font-bold text-sm md:text-base">{ev.title}</div>
              <div className="text-xs text-white/55 mt-1">{faDateTime(ev.starts_at)} · {ev.location_name || "—"}</div>
              <div className="text-xs text-white/55 mt-1">
                ظرفیت: {faNum(ev.capacity - ev.available)} رزروشده از {faNum(ev.capacity)} · باقی‌مانده: <span className="text-[#38e8d8]">{faNum(ev.available)}</span> · قیمت: {faPrice(ev.price)}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <button onClick={() => openEdit(ev)} className="btn-ghost !py-1.5 !px-4 !text-[11px]">ویرایش</button>
                <button onClick={() => showAttendees(ev)} className="btn-dark !py-1.5 !px-4 !text-[11px]">شرکت‌کنندگان</button>
                <a href={`/api/admin/events/${ev.id}/export`} className="btn-dark !py-1.5 !px-4 !text-[11px]">Excel</a>
                <button onClick={() => remove(ev)} className="btn-danger !py-1.5 !px-4 !text-[11px]">حذف</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function F({ label, children }: { label: string; children: any }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
