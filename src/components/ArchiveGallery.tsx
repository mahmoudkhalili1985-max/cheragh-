import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";

type Shot = { src: string; title: string; slug: string };

// A small curated selection of past CHERAGH nights (from E:\CheraghEvents)
const SHOTS: Shot[] = [
  { src: "/archive-media/intro/01.jpg", title: "فصل مقدماتی — ده شب زیر آسمان", slug: "archive-intro-season" },
  { src: "/archive-media/home/02.jpg", title: "فصل ایران ۱ — درباره خانه", slug: "archive-iran-season-home" },
  { src: "/archive-media/osture/02.jpg", title: "فصل ایران ۲ — درباره اسطوره", slug: "archive-iran-season-myth" },
  { src: "/archive-media/neshast/01.jpg", title: "نشست‌های چراغ", slug: "archive-iran-season-review" },
];

// pile look for each card in the album
const PILE = [
  { r: -4, x: -6, y: 8 },
  { r: 3.5, x: 7, y: 12 },
  { r: -2.5, x: -4, y: 3 },
  { r: 5, x: 5, y: 6 },
];

export default function ArchiveGallery() {
  const [peeled, setPeeled] = useState(0);
  const [zoom, setZoom] = useState<Shot | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

  // the album becomes clear as it enters the screen and fades only when it is almost gone
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const m = vh * 0.12;
      const edge = Math.min((vh - r.top) / m, r.bottom / m, 1);
      const t = Math.max(0, Math.min(1, edge));
      const e = t * t * (3 - 2 * t);
      el.style.opacity = String(0.3 + 0.7 * e);
      el.style.transform = `scale(${0.97 + 0.03 * e})`;
      el.style.filter = `blur(${(1 - e) * 2}px) saturate(${0.88 + 0.12 * e})`;
    };
    update();
    const t1 = window.setTimeout(update, 300);
    const t2 = window.setTimeout(update, 1200);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // lightbox: close on Escape and lock the page scroll behind it
  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(null);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [zoom]);

  const remaining = SHOTS.length - peeled;
  const top = peeled < SHOTS.length ? SHOTS[peeled] : null;

  return (
    <>
      <div className="lg:pt-2">
        <div ref={wrap} style={{ opacity: 0.3 }}>
          {/* ===== photo album ===== */}
          <div className="mx-auto w-full max-w-[15rem] lg:max-w-none">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold text-[#f5c56b]">📷 آلبوم رویدادهای گذشته چراغ</div>
              <span className="text-[10px] text-white/45">{top ? `${remaining} عکس روی هم` : "پایان آلبوم"}</span>
            </div>

            <div className="relative w-full aspect-[4/5] select-none">
              {SHOTS.map((s, i) => {
                const depth = i - peeled;
                const p = PILE[i];
                const gone = depth < 0;
                const isTop = depth === 0;
                const style: React.CSSProperties = gone
                  ? {
                      opacity: 0,
                      transform: `translate(${i % 2 ? 70 : -70}px, -60px) rotate(${i % 2 ? 16 : -16}deg) scale(0.82)`,
                      pointerEvents: "none",
                    }
                  : isTop
                    ? { opacity: 1, transform: "translate(0px, 0px) rotate(0deg) scale(1)", zIndex: 20 }
                    : {
                        opacity: 0.92,
                        transform: `translate(${p.x}px, ${p.y}px) rotate(${p.r}deg) scale(${Math.max(0.8, 1 - Math.min(depth, 3) * 0.055)})`,
                        zIndex: 20 - depth,
                      };
                return (
                  <div
                    key={s.src}
                    role={isTop ? "button" : undefined}
                    tabIndex={isTop ? 0 : -1}
                    aria-hidden={!isTop}
                    aria-label={isTop ? `کنار زدن عکس: ${s.title}` : s.title}
                    onClick={() => isTop && setPeeled((n) => n + 1)}
                    onKeyDown={(e) => {
                      if (!isTop || e.target !== e.currentTarget) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setPeeled((n) => n + 1);
                      }
                    }}
                    className="album-card group absolute inset-0 block w-full text-right focus:outline-none cursor-pointer"
                    style={style}
                  >
                    <div className="fade-shot block h-full w-full overflow-hidden rounded-[1.5rem] bg-white/[0.04] shadow-[0_18px_45px_-18px_rgba(0,0,0,0.9)] ring-1 ring-white/10">
                      <img
                        src={s.src}
                        alt={s.title}
                        loading="lazy"
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                    </div>
                    {isTop && (
                      <div className="absolute inset-x-2 bottom-2 z-30 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setZoom(s)}
                          className="flex-1 rounded-full border border-white/15 bg-black/65 px-2 py-2 text-[11px] font-bold text-white backdrop-blur transition-colors hover:bg-black/80"
                          aria-label={`بزرگ‌نمایی عکس: ${s.title}`}
                        >
                          ⤢ بزرگ‌نمایی
                        </button>
                        <Link
                          to={`/events/${s.slug}`}
                          className="flex-1 rounded-full bg-[#f5c56b] px-2 py-2 text-center text-[11px] font-bold text-[#1a1204] transition-all hover:brightness-110"
                          aria-label={`رفتن به صفحه رویداد: ${s.title}`}
                        >
                          صفحه رویداد ←
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}

              {!top && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-[1.5rem] border border-dashed border-white/15 bg-white/[0.02] text-center px-4">
                  <div className="text-2xl">✦</div>
                  <div className="text-xs leading-6 text-white/60">همه عکس‌های این آلبوم را دیدی</div>
                  <button
                    type="button"
                    onClick={() => setPeeled(0)}
                    className="btn-ghost !px-4 !py-2 !text-[11px]"
                  >
                    ↺ دوباره بچین
                  </button>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 min-h-[2rem]">
              <div className="text-[10px] leading-4 text-white/55 min-w-0">
                {top ? (
                  <>
                    <span className="text-white/35">روی عکس بزن تا کنار برود · </span>
                    {top.title}
                  </>
                ) : (
                  "چراغ — رویدادهای گذشته"
                )}
              </div>
              {peeled > 0 && top && (
                <button
                  type="button"
                  onClick={() => setPeeled(0)}
                  className="shrink-0 text-[10px] text-[#f5c56b] hover:text-[#ffe3a8] transition-colors"
                  aria-label="چیدن دوباره عکس‌ها"
                >
                  ↺ از اول
                </button>
              )}
            </div>
          </div>

          {/* ===== videos: one box with a button to the videos page ===== */}
          <div className="mx-auto mt-7 w-full max-w-[22rem] lg:max-w-none">
            <div className="rounded-3xl border border-red-500/25 bg-gradient-to-l from-red-500/10 via-white/[0.03] to-white/[0.03] p-5 text-center">
              <div className="text-[11px] font-bold text-[#f5c56b] mb-1">🎬 کلیپ‌های رویدادهای گذشته</div>
              <p className="text-[11px] leading-6 text-white/60 mb-4">
                ویدیوهای رویدادهای گذشته چراغ را در صفحه یوتیوب گروه ببینید.
              </p>
              <Link to="/videos" className="btn-gold !py-2.5 !px-5 !text-xs">
                ▶ یوتیوب گروه چراغ
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ===== photo zoom (portal so it always covers the whole page) ===== */}
      {zoom &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] overflow-y-auto bg-[#02040c]/95 backdrop-blur-md"
            onClick={() => setZoom(null)}
            role="dialog"
            aria-modal="true"
            aria-label={zoom.title}
            dir="rtl"
          >
            <div
              className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-gradient-to-b from-[#02040c] via-[#02040c]/90 to-transparent px-4 py-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-w-0 truncate text-xs font-bold text-white/90 md:text-sm">{zoom.title}</div>
              <button
                type="button"
                onClick={() => setZoom(null)}
                className="shrink-0 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
                aria-label="بستن پنجره"
              >
                ✕ بستن
              </button>
            </div>
            <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 px-4 pb-10">
              <div className="flex w-full max-w-4xl flex-col items-center gap-4" onClick={(e) => e.stopPropagation()}>
                <img
                  src={zoom.src}
                  alt={zoom.title}
                  className="mx-auto max-h-[70vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl ring-1 ring-white/15 md:max-h-[76vh]"
                />
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Link to={`/events/${zoom.slug}`} onClick={() => setZoom(null)} className="btn-gold !px-4 !py-2 !text-xs">
                    صفحه رویداد ←
                  </Link>
                  <button type="button" onClick={() => setZoom(null)} className="btn-ghost !px-4 !py-2 !text-xs">
                    بستن
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
