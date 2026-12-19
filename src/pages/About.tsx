import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { Reveal } from "../components/ui";
import { faNum } from "../lib/format";

export default function About() {
  const { site } = useApp();
  const about = site?.about || {};
  const brand = site?.brand || {};
  const members = site?.members || [];
  const contact = site?.contact || {};
  const tourism = about.tourism || {};

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="text-center mb-14">
          <div className="chip border-[#f5c56b]/30 bg-[#f5c56b]/10 text-[#ffe3a8] mb-4">{brand.name || "گروه علمی چراغ"} — {brand.latin || "CHERAGH"}</div>
          <h1 className="section-title gradient-text mb-4">{brand.slogan || "چراغ؛ روزنه‌ای از نور، به وسعت کیهان"}</h1>
          <p className="text-white/65 max-w-2xl mx-auto leading-8 text-sm md:text-base">{brand.message}</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8 mb-16">
          <Reveal className="lg:col-span-2">
            <div className="glass rounded-3xl p-7 md:p-9 h-full">
              <h2 className="text-xl font-black text-[#ffe3a8] mb-5">داستان شکل‌گیری گروه</h2>
              {(about.story || "").split("\n\n").map((p: string, i: number) => (
                <p key={i} className="text-sm md:text-[15px] leading-8 text-white/75 mb-4">{p}</p>
              ))}
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="glass rounded-3xl p-7 h-full flex flex-col justify-center text-center border-[#f5c56b]/25">
              <div className="text-xs tracking-[0.4em] text-[#f5c56b] mb-4" dir="ltr">LIGHT IN THE DARK</div>
              <div className="text-4xl mb-4">✦</div>
              <p className="text-sm leading-8 text-white/75">
                همان‌طور که چراغ با تاباندن نور بخشی از تاریکی را روشن می‌کند، گروه چراغ نیز می‌خواهد روزنه‌ای از نور و آگاهی به ذهن انسان‌ها بتاباند.
              </p>
            </div>
          </Reveal>
        </div>

        <Reveal>
          <div className="glass rounded-3xl p-7 md:p-9 mb-16">
            <h2 className="text-xl md:text-2xl font-black text-[#ffe3a8] mb-6 text-center">مأموریت گروه</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {(about.mission || []).map((m: string, i: number) => (
                <div key={i} className="flex items-start gap-3 rounded-2xl bg-white/[0.03] border border-white/8 p-4">
                  <span className="w-8 h-8 rounded-full bg-[#f5c56b]/15 text-[#f5c56b] flex items-center justify-center text-xs font-black shrink-0">{faNum(i + 1)}</span>
                  <span className="text-sm leading-7 text-white/80">{m}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className="glass rounded-3xl p-7 md:p-9 mb-16 border-[#38e8d8]/20">
            <div className="chip border-[#38e8d8]/30 bg-[#38e8d8]/10 text-[#9ff3ea] mb-3">پیوند نجوم و گردشگری علمی</div>
            <h2 className="text-xl md:text-2xl font-black mb-4">{tourism.title || "نجوم و گردشگری علمی"}</h2>
            <p className="text-sm leading-8 text-white/70 mb-6 max-w-3xl">{tourism.text}</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(tourism.points || []).map((p: string, i: number) => (
                <div key={i} className="rounded-2xl bg-white/[0.03] border border-white/8 px-4 py-3 text-sm text-white/80 flex items-center gap-2">
                  <span className="text-[#38e8d8]">◈</span> {p}
                </div>
              ))}
            </div>
            <Link to="/events?tab=tours" className="btn-gold !py-2.5 !text-xs mt-6">مشاهده تورهای نجومی</Link>
          </div>
        </Reveal>

        <Reveal>
          <h2 className="text-2xl font-black text-center mb-8">اعضای گروه و برگزارکنندگان</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-16">
            {members.map((m: any, i: number) => (
              <div key={i} className="card card-hover p-6 text-center">
                <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[#f5c56b] via-[#6d3bd4] to-[#38e8d8] p-[2px] mb-4">
                  <div className="w-full h-full rounded-full bg-[#070d1f] flex items-center justify-center text-xl font-black text-[#ffe3a8]">
                    {(m.name || "چ").slice(0, 1)}
                  </div>
                </div>
                <div className="font-bold text-sm">{m.name}</div>
                <div className="text-[11px] text-[#f5c56b] mt-1 mb-2">{m.role}</div>
                <p className="text-xs leading-6 text-white/55">{m.bio}</p>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal>
          <div className="glass-strong rounded-3xl p-8 text-center border-[#f5c56b]/25">
            <h2 className="text-xl font-black mb-4">با ما همراه شوید</h2>
            <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-white/70 mb-6">
              {contact.phone && <span>تلفن: <span dir="ltr">{contact.phone}</span></span>}
              {contact.email && <span dir="ltr">{contact.email}</span>}
              {contact.address && <span>{contact.address}</span>}
              {contact.hours && <span>{contact.hours}</span>}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/events" className="btn-gold">رزرو رویداد</Link>
              <Link to="/articles" className="btn-ghost">مطالعه مقالات</Link>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
