import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { faDate, faNum } from "../lib/format";
import { Spinner } from "../components/ui";

const CHANNEL = "https://www.youtube.com/@cheragh";

const isYouTube = (u: string) => /youtube\.com|youtu\.be/i.test(u || "");

export default function Videos() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/api/events?type=past").then((r) => {
      if (r.ok) setEvents(r.events || []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <div className="chip border-red-400/30 bg-red-500/10 text-red-200 mb-3">▶ یوتیوب گروه چراغ</div>
            <h1 className="text-2xl md:text-3xl font-black">ویدیوهای رویدادهای گذشته</h1>
            <p className="text-sm text-white/60 mt-2 leading-7">
              یکی از رویدادهای گذشته را انتخاب کنید تا ویدیوی آن در یوتیوب باز شود.
            </p>
          </div>
          <a href={CHANNEL} target="_blank" rel="noreferrer" className="btn-ghost !py-2.5 !text-xs">
            ▶ کانال یوتیوب چراغ ↗
          </a>
        </div>

        {loading ? (
          <Spinner />
        ) : events.length === 0 ? (
          <div className="glass rounded-3xl p-10 text-center text-sm text-white/55">
            هنوز رویداد گذشته‌ای ثبت نشده است. <Link to="/events" className="text-[#f5c56b] underline">مشاهده رویدادها</Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {events.map((ev) => {
              const ready = isYouTube(ev.video_url);
              const views = Number(ev.video_views) || 0;
              const likes = Number(ev.video_likes) || 0;
              const inner = (
                <>
                  <div className="relative aspect-video overflow-hidden">
                    <img
                      src={ev.cover}
                      alt={ev.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#04060f] via-black/20 to-transparent" />
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-full text-sm text-white shadow-lg transition-transform group-hover:scale-110 ${
                          ready ? "bg-red-600/90" : "bg-black/60 ring-1 ring-white/25"
                        }`}
                      >
                        ▶
                      </span>
                    </span>
                    <span className="absolute top-3 right-3 chip bg-black/55 border-white/20 text-white/85 backdrop-blur text-[10px]">
                      {faDate(ev.starts_at)}
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="text-sm font-bold leading-7 text-white/90 transition-colors group-hover:text-[#ffe3a8]">
                      {ev.title}
                    </div>
                    {ev.excerpt && <p className="mt-1.5 text-[11px] leading-6 text-white/55 line-clamp-2">{ev.excerpt}</p>}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                      {ready ? (
                        <span className="text-red-400/90">▶ تماشا در یوتیوب</span>
                      ) : (
                        <span className="text-white/40">ویدیو به‌زودی منتشر می‌شود</span>
                      )}
                      {(views > 0 || likes > 0) && (
                        <span className="text-white/45">
                          {faNum(views)} بازدید · {faNum(likes)} لایک
                        </span>
                      )}
                    </div>
                  </div>
                </>
              );
              return ready ? (
                <a
                  key={ev.id}
                  href={ev.video_url}
                  target="_blank"
                  rel="noreferrer"
                  className="card card-hover block group"
                  aria-label={`تماشای ویدیوی رویداد در یوتیوب: ${ev.title}`}
                >
                  {inner}
                </a>
              ) : (
                <div key={ev.id} className="card block opacity-75 cursor-default" aria-disabled="true">
                  {inner}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-10 text-center">
          <Link to="/" className="btn-ghost !py-2.5 !text-xs">→ بازگشت به صفحه اصلی</Link>
        </div>
      </div>
    </div>
  );
}
