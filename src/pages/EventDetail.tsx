import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { useApp } from "../context/AppContext";
import { Alert, MapLink, MockBadge, RichText, Spinner, StatusBadge } from "../components/ui";
import { faDate, faDateTime, faNum, faPrice, faTime } from "../lib/format";

export default function EventDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useApp();
  const [event, setEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [names, setNames] = useState<string[]>(["", "", "", "", "", "", "", "", "", ""]);
  const [note, setNote] = useState("");
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [lightbox, setLightbox] = useState<number | null>(null);

  const gallery: string[] = event?.gallery || [];

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      else if (e.key === "ArrowLeft") setLightbox((i) => (i === null ? i : (i + 1) % gallery.length));
      else if (e.key === "ArrowRight") setLightbox((i) => (i === null ? i : (i - 1 + gallery.length) % gallery.length));
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightbox, gallery.length]);

  useEffect(() => {
    setLoading(true);
    api(`/api/events/${slug}`).then((r) => {
      if (r.ok) setEvent(r.event);
      setLoading(false);
    });
  }, [slug]);

  if (loading) return <div className="pt-36"><Spinner /></div>;
  if (!event) return <div className="pt-40 text-center text-white/60">رویداد پیدا نشد. <Link to="/events" className="text-[#f5c56b] underline">بازگشت به رویدادها</Link></div>;

  const soldOut = event.available <= 0;
  const canBook = !event.is_past && event.booking_enabled && !soldOut;
  const total = event.price * qty;

  const submit = async () => {
    setError("");
    if (!user) {
      navigate(`/login?next=/events/${event.slug}`);
      return;
    }
    if (!agree) {
      setError("لطفاً شرایط حضور و قوانین لغو رزرو را تأیید کنید.");
      return;
    }
    const participants = names.slice(0, qty).map((n) => n.trim());
    setSubmitting(true);
    const r = await api("/api/reservations", { method: "POST", body: { event_id: event.id, quantity: qty, participants, note } });
    setSubmitting(false);
    if (!r.ok) {
      setError(r.error || "خطا در ثبت رزرو");
      return;
    }
    navigate(r.payUrl);
  };

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 px-5">
      <div className="mx-auto max-w-6xl">
        <Link to="/events" className="text-xs text-white/55 hover:text-[#f5c56b] mb-4 inline-block">→ بازگشت به رویدادها</Link>

        <div className="relative rounded-[2rem] overflow-hidden h-64 md:h-96 mb-8">
          <img src={event.cover} alt={event.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#04060f] via-[#04060f]/40 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-6 md:p-10">
            <div className="flex flex-wrap gap-2 mb-3">
              <span className="chip bg-[#f5c56b]/15 border-[#f5c56b]/40 text-[#ffe3a8]">{event.category === "tour" ? "تور نجومی" : "رویداد علمی"}</span>
              {event.is_online && <span className="chip bg-sky-500/20 border-sky-400/40 text-sky-200">آنلاین</span>}
              {event.is_past && <span className="chip bg-white/15 border-white/25 text-white/85">برگزار شده</span>}
            </div>
            <h1 className="text-2xl md:text-4xl font-black leading-tight max-w-3xl">{event.title}</h1>
            <p className="text-white/70 text-sm mt-2 max-w-2xl">{event.excerpt}</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="glass rounded-3xl p-6 md:p-8 grid sm:grid-cols-2 gap-5">
              <Info icon="◷" label="تاریخ و ساعت" value={`${faDate(event.starts_at)} — ساعت ${faTime(event.starts_at)}`} />
              <Info icon="◈" label={event.is_online ? "محل برگزاری" : "مکان"} value={event.is_online ? "برگزاری آنلاین (لینک پس از ثبت‌نام ارسال می‌شود)" : event.location_name} />
              <Info icon="✧" label="سخنران / برگزارکننده" value={event.speaker || "تیم چراغ"} sub={event.speaker_bio} />
              <Info icon="◉" label="مدت برنامه" value={`${faNum(Math.round(event.duration_minutes / 60))} ساعت`} />
            </div>

            {!event.is_past && event.latitude != null && (
              <div className="glass rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-white/70">موقعیت مکانی رویداد روی نقشه</div>
                <MapLink lat={event.latitude} lng={event.longitude} label={event.location_name} />
              </div>
            )}

            <div className="glass rounded-3xl p-6 md:p-8">
              <h2 className="text-xl font-black text-[#ffe3a8] mb-4">درباره این برنامه</h2>
              <RichText text={event.description} />
            </div>

            {!event.is_past && event.agenda?.length > 0 && (
              <div className="glass rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-black text-[#ffe3a8] mb-5">برنامه و سرفصل‌ها</h2>
                <div className="relative pr-5 space-y-5 before:content-[''] before:absolute before:right-[5px] before:top-2 before:bottom-2 before:w-px before:bg-gradient-to-b before:from-[#f5c56b] before:to-transparent">
                  {event.agenda.map((a: any, i: number) => (
                    <div key={i} className="relative">
                      <span className="absolute -right-5 top-1.5 w-[11px] h-[11px] rounded-full bg-[#f5c56b] shadow-[0_0_12px_#f5c56b]" />
                      <div className="text-xs text-[#f5c56b] font-bold mb-1">{faNum(a.time)}</div>
                      <div className="text-sm text-white/85">{a.title}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {event.conditions && (
              <div className="glass rounded-3xl p-6 md:p-8">
                <h2 className="text-xl font-black text-[#ffe3a8] mb-3">شرایط حضور و رزرو</h2>
                <p className="text-sm leading-8 text-white/70">{event.conditions}</p>
              </div>
            )}

            {event.is_past && (
              <div className="glass rounded-3xl p-6 md:p-8 border-[#38e8d8]/20">
                <h2 className="text-xl font-black text-[#9ff3ea] mb-3">گزارش برگزاری</h2>
                <p className="text-sm leading-8 text-white/75 whitespace-pre-line">{event.report || "گزارش این رویداد به‌زودی منتشر می‌شود."}</p>
                {event.video_url && (
                  <a href={event.video_url} target="_blank" rel="noreferrer" className="btn-ghost !py-2.5 !text-xs mt-5">▶ مشاهده ویدئوی رویداد</a>
                )}
                {event.gallery?.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-6">
                    {event.gallery.map((g: string, i: number) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setLightbox(i)}
                        className="relative group rounded-xl overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#f5c56b]"
                        aria-label={`نمایش عکس ${faNum(i + 1)}`}
                      >
                        <img src={g} alt={`عکس ${faNum(i + 1)} از ${faNum(event.gallery.length)}`} loading="lazy" className="w-full h-36 object-cover transition-transform duration-300 group-hover:scale-105 cursor-zoom-in" />
                        <span className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                          <span className="opacity-0 group-hover:opacity-100 transition-opacity text-white text-xl">⤢</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Booking panel */}
          <div className="lg:col-span-1">
            <div className="glass-strong rounded-3xl p-6 md:p-7 lg:sticky lg:top-28 border-[#f5c56b]/25">
              {event.is_past ? (
                <div className="text-center">
                  <div className="text-4xl mb-3">✦</div>
                  <div className="font-black text-lg mb-2">این رویداد برگزار شده است</div>
                  <p className="text-sm text-white/60 leading-7 mb-5">می‌توانید گزارش آن را در همین صفحه بخوانید یا رویدادهای آینده را ببینید.</p>
                  <Link to="/events" className="btn-gold w-full">رویدادهای آینده</Link>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm text-white/60">هزینه ثبت‌نام</span>
                    <span className="text-xl font-black text-[#38e8d8]">{faPrice(event.price)}</span>
                  </div>
                  <div className="mb-5">
                    <div className="flex justify-between text-xs text-white/55 mb-2">
                      <span>ظرفیت باقی‌مانده</span>
                      <span>{faNum(event.available)} از {faNum(event.capacity)} نفر</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-l from-[#f5c56b] to-[#38e8d8]" style={{ width: `${Math.min(100, (event.available / event.capacity) * 100)}%` }} />
                    </div>
                  </div>

                  {!canBook ? (
                    <Alert type="warn">{soldOut ? "ظرفیت این رویداد تکمیل شده است." : "رزرو این رویداد در حال حاضر غیرفعال است."}</Alert>
                  ) : (
                    <>
                      <label className="label">تعداد نفرات</label>
                      <div className="flex items-center gap-3 mb-4">
                        <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-lg font-bold">−</button>
                        <div className="flex-1 text-center font-black text-lg">{faNum(qty)} نفر</div>
                        <button onClick={() => setQty((q) => Math.min(10, event.available, q + 1))} className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-lg font-bold">+</button>
                      </div>

                      <label className="label">نام شرکت‌کنندگان (اختیاری)</label>
                      <div className="space-y-2 mb-4 max-h-44 overflow-auto pl-1">
                        {Array.from({ length: qty }).map((_, i) => (
                          <input
                            key={i}
                            className="field !py-2.5 !text-xs"
                            placeholder={`نام نفر ${faNum(i + 1)}`}
                            value={names[i]}
                            onChange={(e) => {
                              const n = [...names];
                              n[i] = e.target.value;
                              setNames(n);
                            }}
                          />
                        ))}
                      </div>
                      <label className="label">توضیح (اختیاری)</label>
                      <textarea className="field !py-2.5 !text-xs mb-4" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="نیاز یا سؤال خاصی دارید؟" />

                      <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 mb-4 text-sm space-y-2">
                        <div className="flex justify-between text-white/65"><span>مبلغ کل</span><span className="font-black text-[#ffe3a8]">{faPrice(total)}</span></div>
                        <div className="text-[11px] leading-6 text-white/50">
                          لغو رزرو تا {faNum(event.cancel_deadline_hours)} ساعت قبل از شروع امکان‌پذیر است و در صورت لغو، {faNum(event.cancel_fee_percent)}٪ به‌عنوان هزینه خدمات کسر می‌شود.
                        </div>
                      </div>

                      <label className="flex items-start gap-2 text-xs leading-6 text-white/65 mb-4 cursor-pointer">
                        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1.5 accent-[#f5c56b]" />
                        <span>شرایط حضور و قوانین لغو و بازپرداخت را خواندم و می‌پذیرم.</span>
                      </label>

                      {error && <div className="mb-3"><Alert>{error}</Alert></div>}

                      <button onClick={submit} disabled={submitting} className="btn-gold w-full">
                        {submitting ? "در حال ثبت..." : user ? "پرداخت و ثبت رزرو" : "ورود و رزرو"}
                      </button>
                      <div className="flex items-center justify-center gap-2 mt-3 text-[11px] text-white/45">
                        <MockBadge /> پرداخت در حالت آزمایشی انجام می‌شود
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {lightbox !== null && gallery[lightbox] && (
        <div
          className="fixed inset-0 z-[100] bg-[#04060f]/95 backdrop-blur-sm flex items-center justify-center p-4 md:p-10"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label="نمایش عکس‌های رویداد"
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            className="absolute top-4 left-4 md:top-6 md:left-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white text-xl leading-none"
            aria-label="بستن"
          >
            ✕
          </button>
          <div className="absolute top-4 right-4 md:top-6 md:right-6 text-xs text-white/60 bg-white/10 rounded-full px-3 py-1.5" dir="ltr">
            {faNum(lightbox + 1)} / {faNum(gallery.length)}
          </div>

          {gallery.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightbox((i) => (i === null ? i : (i - 1 + gallery.length) % gallery.length));
              }}
              className="absolute right-3 md:right-6 w-11 h-11 md:w-14 md:h-14 rounded-full bg-white/10 hover:bg-[#f5c56b] hover:text-[#04060f] text-white text-2xl flex items-center justify-center transition-colors"
              aria-label="عکس قبلی"
            >
              ›
            </button>
          )}

          <img
            src={gallery[lightbox]}
            alt={`عکس ${faNum(lightbox + 1)} از ${faNum(gallery.length)}`}
            className="max-w-full max-h-full object-contain rounded-xl shadow-2xl select-none"
            onClick={(e) => e.stopPropagation()}
          />

          {gallery.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightbox((i) => (i === null ? i : (i + 1) % gallery.length));
              }}
              className="absolute left-3 md:left-6 w-11 h-11 md:w-14 md:h-14 rounded-full bg-white/10 hover:bg-[#f5c56b] hover:text-[#04060f] text-white text-2xl flex items-center justify-center transition-colors"
              aria-label="عکس بعدی"
            >
              ‹
            </button>
          )}

          {gallery.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 max-w-[90vw] overflow-x-auto px-2 py-1" onClick={(e) => e.stopPropagation()}>
              {gallery.map((g, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setLightbox(i)}
                  className={`w-12 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${i === lightbox ? "border-[#f5c56b] opacity-100" : "border-transparent opacity-50 hover:opacity-90"}`}
                  aria-label={`عکس ${faNum(i + 1)}`}
                >
                  <img src={g} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Info({ icon, label, value, sub }: { icon: string; label: string; value: string; sub?: string }) {
  return (
    <div className="flex gap-3">
      <span className="w-10 h-10 rounded-xl bg-[#f5c56b]/12 text-[#f5c56b] flex items-center justify-center shrink-0">{icon}</span>
      <div>
        <div className="text-[11px] text-white/45 mb-1">{label}</div>
        <div className="text-sm text-white/90 leading-6">{value}</div>
        {sub && <div className="text-xs text-white/45 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}
