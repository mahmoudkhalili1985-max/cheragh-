import { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import SpaceJourney, { BodyInfo } from "../three/SpaceJourney";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { Reveal } from "../components/ui";
import ArchiveGallery from "../components/ArchiveGallery";
import { faDateShort, faPrice, faTime, faNum } from "../lib/format";

export default function Home() {
  const { site, user } = useApp();
  const [events, setEvents] = useState<any[]>([]);
  const [articles, setArticles] = useState<any[]>([]);
  const [body, setBody] = useState<BodyInfo | null>(null);
  const heroTextRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api("/api/events?type=upcoming").then((r) => r.ok && setEvents((r.events || []).slice(0, 3)));
    api("/api/articles").then((r) => r.ok && setArticles((r.articles || []).slice(0, 3)));
  }, []);

  useEffect(() => {
    const el = heroTextRef.current;
    if (!el) return;
    const onScroll = () => {
      const y = window.scrollY || 0;
      const vh = window.innerHeight || 1;
      const t = Math.min(1, y / (vh * 0.6));
      const ease = t * t * (3 - 2 * t);
      // text comes toward the camera, then exits to the right of the camera and fades
      const scale = 1 + ease * 0.6;
      el.style.transform = `translateX(${ease * 160}px) scale(${scale})`;
      el.style.opacity = String(1 - ease * 0.9);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const onSelect = useCallback((b: BodyInfo) => setBody(b), []);
  const h = site?.home || {};
  const about = site?.about || {};
  const brand = site?.brand || {};
  const tourism = about.tourism || {};

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="relative">
      <SpaceJourney onSelect={onSelect} />

      {/* live body info panel */}
      {body && (
        <div className="fixed bottom-4 left-4 right-4 md:right-auto md:w-96 z-40 glass-strong rounded-2xl p-5 border-[#f5c56b]/30 shadow-glow">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs tracking-widest text-[#f5c56b]" dir="ltr">{body.latin}</div>
              <div className="text-xl font-black">{body.name}</div>
            </div>
            <button onClick={() => setBody(null)} className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-sm" aria-label="بستن">✕</button>
          </div>
          <p className="text-sm leading-7 text-white/75 mt-2">{body.desc}</p>
          <div className="mt-3 text-xs leading-6 text-[#38e8d8] bg-[#38e8d8]/10 border border-[#38e8d8]/20 rounded-xl px-3 py-2">
            ✦ {body.fact}
          </div>
        </div>
      )}

      <div className="relative z-10">
        {/* ============ HERO ============ */}
        <section className="min-h-screen flex flex-col justify-end md:justify-center px-5 pb-20 pt-32 relative">
          <div className="pointer-events-none absolute inset-0 -z-[1] bg-[radial-gradient(ellipse_at_75%_50%,rgba(4,6,15,0.86)_0%,rgba(4,6,15,0.45)_45%,transparent_70%)] hidden md:block" />
          <div ref={heroTextRef} className="w-full md:w-1/2 md:me-auto text-start md:ps-8" style={{ willChange: "transform, opacity" }}>
          <Reveal>
            <div className="chip border-[#f5c56b]/30 bg-[#f5c56b]/10 text-[#ffe3a8] mb-5">
              ✦ {brand.name || "گروه علمی چراغ"} — {brand.latin || "CHERAGH"}
            </div>
          </Reveal>
          <Reveal delay={120}>
            <h1 className="section-title max-w-4xl mx-auto gradient-text drop-shadow-[0_0_40px_rgba(245,197,107,0.25)]">
              {h.heroTitle || "از زمین فراتر برو؛ جهان را دوباره کشف کن."}
            </h1>
          </Reveal>
          <Reveal delay={240}>
            <p className="mt-5 text-lg md:text-2xl font-medium text-white/85">{h.heroSubtitle || "جایی برای پیوند علم، هنر، اندیشه و بی‌نهایت."}</p>
          </Reveal>
          <Reveal delay={360}>
            <p className="mt-4 max-w-2xl mx-auto text-sm md:text-base leading-8 text-white/60">{h.heroText}</p>
          </Reveal>
          <Reveal delay={480}>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button onClick={() => scrollTo("journey")} className="btn-gold">
                {h.primaryCta || "ورود به دنیای اکتشاف"} <span>↓</span>
              </button>
              <Link to="/events" className="btn-ghost">
                {h.secondaryCta || "مشاهده رویدادهای آینده"}
              </Link>
            </div>
          </Reveal>
          <div className="mt-10 flex items-center justify-center md:justify-start gap-2 text-xs text-white/45 animate-pulse">
            <span className="w-5 h-8 rounded-full border border-white/30 flex items-start justify-center p-1"><span className="w-1 h-1.5 rounded-full bg-[#f5c56b]" /></span>
            با اسکرول به سفر فضایی بروید · روی سیارات کلیک کنید
          </div>
          </div>
        </section>

        {/* ============ ABOUT / EARTH ============ */}
        <section id="journey" className="min-h-screen flex items-center px-5 py-24">
          <div className="mx-auto max-w-6xl w-full grid md:grid-cols-2 gap-8 items-center">
            <Reveal className="md:col-start-2">
              <div className="glass-strong rounded-3xl p-7 md:p-9 border-[#f5c56b]/20">
                <div className="chip border-[#38e8d8]/30 bg-[#38e8d8]/10 text-[#9ff3ea] mb-4">ایستگاه ۱ · زمین، خانه ما</div>
                <h2 className="section-title !text-2xl md:!text-4xl mb-4">
                  ما کیستیم؟ <span className="gradient-text">گروه علمی چراغ</span>
                </h2>
                <p className="text-sm md:text-[15px] leading-8 text-white/75">
                  {(about.story || "").split("\n\n")[0]?.slice(0, 320)}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link to="/about" className="btn-gold !py-2.5 !text-xs">داستان کامل گروه</Link>
                  <Link to="/articles" className="btn-ghost !py-2.5 !text-xs">مقالات علمی</Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ============ EVENTS / SOLAR SYSTEM ============ */}
        <section className="min-h-screen flex items-center px-5 py-24">
          <div className="mx-auto max-w-6xl w-full">
            <Reveal>
              <div className="glass-strong rounded-3xl p-7 md:p-9 border-white/10">
                <div className="grid lg:grid-cols-[minmax(0,1fr)_14rem] xl:grid-cols-[minmax(0,1fr)_15rem] gap-8 lg:gap-10 items-start">
                <div>
                <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
                  <div>
                    <div className="chip border-[#f5c56b]/30 bg-[#f5c56b]/10 text-[#ffe3a8] mb-3">ایستگاه ۲ · منظومه شمسی</div>
                    <h2 className="section-title !text-2xl md:!text-4xl">رویدادها و <span className="gradient-text">شب‌های رصدی</span></h2>
                    <p className="text-sm text-white/60 mt-2">از کنار سیارات عبور کن و در رویدادهای علمی و تورهای نجومی ما ثبت‌نام کن.</p>
                  </div>
                  <Link to="/events" className="btn-ghost !py-2.5 !text-xs">همه رویدادها ←</Link>
                </div>
                <div className="grid md:grid-cols-3 gap-5">
                  {events.map((ev, i) => (
                    <Reveal key={ev.id} delay={i * 100}>
                      <Link to={`/events/${ev.slug}`} className="card card-hover block group h-full">
                        <div className="relative h-40 overflow-hidden">
                          <img src={ev.cover} alt={ev.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#070d1f] via-transparent to-transparent" />
                          <span className="absolute top-3 right-3 chip bg-black/50 border-white/20 text-white/90 backdrop-blur">
                            {ev.category === "tour" ? "تور نجومی" : "رویداد علمی"}
                          </span>
                        </div>
                        <div className="p-5">
                          <div className="text-xs text-[#f5c56b] mb-2">{faDateShort(ev.starts_at)} · {faTime(ev.starts_at)}</div>
                          <h3 className="font-bold text-base leading-7 group-hover:text-[#ffe3a8] transition-colors">{ev.title}</h3>
                          <p className="text-xs leading-6 text-white/55 mt-2 line-clamp-2">{ev.excerpt}</p>
                          <div className="flex items-center justify-between mt-4 text-xs">
                            <span className="text-[#38e8d8]">{faPrice(ev.price)}</span>
                            <span className="text-white/50">{faNum(ev.available)} جای باقی‌مانده</span>
                          </div>
                        </div>
                      </Link>
                    </Reveal>
                  ))}
                </div>
                </div>
                <ArchiveGallery />
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ============ ARTICLES / GALAXY ============ */}
        <section className="min-h-screen flex items-center px-5 py-24">
          <div className="mx-auto max-w-6xl w-full grid lg:grid-cols-5 gap-8 items-center">
            <Reveal className="lg:col-span-3">
              <div className="glass-strong rounded-3xl p-7 md:p-9">
                <div className="chip border-[#9f8cff]/40 bg-[#6d3bd4]/20 text-[#d6c8ff] mb-3">ایستگاه ۳ · کهکشان دانش</div>
                <h2 className="section-title !text-2xl md:!text-4xl mb-2">دانش و <span className="gradient-text">مقالات علمی</span></h2>
                <p className="text-sm text-white/60 mb-6">روایت‌هایی از پیوند کیهان با زمین، زندگی و هنر انسان.</p>
                <div className="space-y-3">
                  {articles.map((a) => (
                    <Link key={a.id} to={`/articles/${a.slug}`} className="flex gap-4 items-center rounded-2xl p-3 hover:bg-white/[0.06] transition-colors group">
                      <img src={a.cover} alt="" loading="lazy" className="w-20 h-16 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#f5c56b] mb-1">{a.category} · {faNum(a.reading_time)} دقیقه مطالعه</div>
                        <div className="text-sm font-bold leading-6 group-hover:text-[#ffe3a8] transition-colors truncate">{a.title}</div>
                      </div>
                    </Link>
                  ))}
                </div>
                <Link to="/articles" className="btn-ghost !py-2.5 !text-xs mt-6">ورود به کتابخانه علمی ←</Link>
              </div>
            </Reveal>
            <Reveal className="lg:col-span-2" delay={150}>
              <div className="glass rounded-3xl p-6 text-center">
                <div className="text-5xl mb-3">✦</div>
                <p className="text-sm leading-8 text-white/70">«ما می‌خواهیم چراغی باشیم برای روشن‌تر دیدن جهان.»</p>
                <div className="text-xs text-[#f5c56b] mt-3">پیام اصلی برند چراغ</div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ============ TOURISM ============ */}
        <section className="min-h-screen flex items-center px-5 py-24">
          <div className="mx-auto max-w-6xl w-full grid md:grid-cols-2 gap-8">
            <Reveal>
              <div className="glass-strong rounded-3xl p-7 md:p-9 border-[#38e8d8]/20">
                <div className="chip border-[#38e8d8]/30 bg-[#38e8d8]/10 text-[#9ff3ea] mb-3">ایستگاه ۴ · آسمان و زمین</div>
                <h2 className="section-title !text-2xl md:!text-4xl mb-4">{tourism.title || "نجوم و گردشگری علمی"}</h2>
                <p className="text-sm leading-8 text-white/70">{tourism.text}</p>
              </div>
            </Reveal>
            <Reveal delay={140}>
              <div className="grid gap-3">
                {(tourism.points || []).map((p: string, i: number) => (
                  <div key={i} className="glass rounded-2xl px-5 py-4 flex items-center gap-3 text-sm text-white/80">
                    <span className="w-8 h-8 rounded-full bg-[#f5c56b]/15 text-[#f5c56b] flex items-center justify-center text-xs font-black shrink-0">{faNum(i + 1)}</span>
                    {p}
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ============ CTA ============ */}
        <section className="min-h-screen flex items-center px-5 py-24">
          <Reveal className="mx-auto max-w-3xl w-full text-center">
            <div className="glass-strong rounded-[2rem] p-8 md:p-14 border-[#f5c56b]/25">
              <div className="text-xs tracking-[0.4em] text-[#f5c56b] mb-4" dir="ltr">CHERAGH</div>
              <h2 className="section-title mb-4">{brand.slogan || "چراغ؛ روزنه‌ای از نور، به وسعت کیهان"}</h2>
              <p className="text-white/65 text-sm md:text-base leading-8 max-w-xl mx-auto">
                به جمع علاقه‌مندان آسمان شب بپیوند، در رویدادهای علمی و شب‌های رصدی شرکت کن و با یک حساب کاربری، رزروهایت را مدیریت کن.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {user ? (
                  <Link to="/account" className="btn-gold">رفتن به حساب کاربری</Link>
                ) : (
                  <Link to="/login" className="btn-gold">عضویت با شماره موبایل</Link>
                )}
                <Link to="/events" className="btn-ghost">رزرو رویداد</Link>
              </div>
            </div>
          </Reveal>
        </section>
      </div>
    </div>
  );
}
