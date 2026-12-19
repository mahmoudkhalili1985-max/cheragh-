import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Spinner, Countdown } from "../components/ui";
import { faDateShort, faTime, faPrice, faNum } from "../lib/format";

export default function Events() {
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [category, setCategory] = useState("");
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api(`/api/events?type=${tab}${category ? `&category=${category}` : ""}`).then((r) => {
      if (r.ok) setEvents(r.events || []);
      setLoading(false);
    });
  }, [tab, category]);

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="text-center mb-10">
          <div className="chip border-[#f5c56b]/30 bg-[#f5c56b]/10 text-[#ffe3a8] mb-4">رویدادها و میتینگ‌ها</div>
          <h1 className="section-title gradient-text">شب‌های رصدی و رویدادهای علمی</h1>
          <p className="text-white/60 text-sm md:text-base mt-3 max-w-2xl mx-auto leading-8">
            رویدادهای آینده را رزرو کن و گزارش و آرشیو رویدادهای برگزارشده را ببین.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
          <div className="glass rounded-full p-1 flex">
            <button
              onClick={() => setTab("upcoming")}
              className={`px-5 py-2 rounded-full text-sm font-bold transition ${tab === "upcoming" ? "bg-gradient-to-l from-[#f5c56b] to-[#ffe3a8] text-[#1a1204]" : "text-white/70"}`}
            >
              رویدادهای آینده
            </button>
            <button
              onClick={() => setTab("past")}
              className={`px-5 py-2 rounded-full text-sm font-bold transition ${tab === "past" ? "bg-gradient-to-l from-[#f5c56b] to-[#ffe3a8] text-[#1a1204]" : "text-white/70"}`}
            >
              آرشیو رویدادهای گذشته
            </button>
          </div>
          <div className="glass rounded-full p-1 flex text-xs">
            {[
              { v: "", l: "همه" },
              { v: "event", l: "رویداد علمی" },
              { v: "tour", l: "تور نجومی" },
            ].map((c) => (
              <button
                key={c.v}
                onClick={() => setCategory(c.v)}
                className={`px-4 py-2 rounded-full font-bold transition ${category === c.v ? "bg-white/15 text-[#ffe3a8]" : "text-white/60"}`}
              >
                {c.l}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <Spinner />
        ) : events.length === 0 ? (
          <div className="glass rounded-3xl p-12 text-center text-white/60">رویدادی در این بخش ثبت نشده است.</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((ev) => {
              const soldOut = ev.available <= 0;
              return (
                <Link key={ev.id} to={`/events/${ev.slug}`} className="card card-hover group flex flex-col">
                  <div className="relative h-48 overflow-hidden">
                    <img src={ev.cover} alt={ev.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#070d1f] via-transparent to-transparent" />
                    <div className="absolute top-3 right-3 flex gap-2">
                      <span className="chip bg-black/55 border-white/20 text-white/90 backdrop-blur">
                        {ev.category === "tour" ? "تور نجومی" : "رویداد علمی"}
                      </span>
                      {ev.is_online && <span className="chip bg-sky-500/20 border-sky-400/40 text-sky-200 backdrop-blur">آنلاین</span>}
                    </div>
                    {ev.is_past ? (
                      <span className="absolute top-3 left-3 chip bg-white/15 border-white/25 text-white/80 backdrop-blur">برگزار شده</span>
                    ) : soldOut ? (
                      <span className="absolute top-3 left-3 chip bg-rose-500/25 border-rose-400/40 text-rose-100 backdrop-blur">تکمیل ظرفیت</span>
                    ) : (
                      <div className="absolute top-3 left-3"><Countdown to={ev.starts_at} /></div>
                    )}
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <div className="text-xs text-[#f5c56b] mb-2">{faDateShort(ev.starts_at)} · ساعت {faTime(ev.starts_at)}</div>
                    <h3 className="font-black text-lg leading-8 group-hover:text-[#ffe3a8] transition-colors">{ev.title}</h3>
                    <p className="text-xs leading-6 text-white/55 mt-2 line-clamp-3 flex-1">{ev.excerpt}</p>
                    <div className="flex items-center gap-2 text-xs text-white/55 mt-4">
                      <span>◈</span> {ev.is_online ? "برگزاری آنلاین" : ev.location_name}
                    </div>
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/10">
                      <span className="text-sm font-bold text-[#38e8d8]">{faPrice(ev.price)}</span>
                      <span className={`text-xs ${soldOut && !ev.is_past ? "text-rose-300" : "text-white/55"}`}>
                        {ev.is_past ? "مشاهده گزارش" : `${faNum(ev.available)} از ${faNum(ev.capacity)} جای باقی‌مانده`}
                      </span>
                    </div>
                    {ev.is_past ? (
                      <span className="btn-ghost !py-2.5 !text-xs mt-4 w-full">مشاهده آرشیو و گزارش</span>
                    ) : (
                      <span className={`!py-2.5 !text-xs mt-4 w-full ${soldOut || !ev.booking_enabled ? "btn-dark" : "btn-gold"}`}>
                        {soldOut ? "ظرفیت تکمیل" : !ev.booking_enabled ? "رزرو غیرفعال" : "جزئیات و رزرو"}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
