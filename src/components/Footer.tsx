import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";

function iconFor(platform: string) {
  if (platform.includes("telegram") || platform.includes("تلگرام")) return TelegramIcon;
  if (platform.includes("bale") || platform.includes("بله")) return BaleIcon;
  if (platform.includes("instagram") || platform.includes("اینستاگرام")) return InstagramIcon;
  if (platform.includes("youtube") || platform.includes("یوتیوب")) return YoutubeIcon;
  return GenericIcon;
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden>
      <path d="M21.5 4.5 18.7 19.2c-.2 1-.8 1.2-1.6.8l-4.4-3.3-2.1 2c-.2.2-.4.4-.9.4l.3-4.5 8.2-7.4c.4-.3-.1-.5-.5-.2L7.3 13.1 3 11.7c-.9-.3-.9-.9.2-1.3l17-6.6c.8-.3 1.4.1 1.3 1.7z" />
    </svg>
  );
}
function BaleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden>
      <path d="M12 2 3 7v10l9 5 9-5V7l-9-5zm0 2.2 6.8 3.8L12 11.8 5.2 8 12 4.2zM5 9.6l6 3.3v6.5l-6-3.3V9.6zm8 9.8v-6.5l6-3.3v6.5l-6 3.3z" />
    </svg>
  );
}
function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
function YoutubeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden>
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
    </svg>
  );
}
function GenericIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
    </svg>
  );
}
import { LampMark } from "./Nav";
import { faNum } from "../lib/format";

export default function Footer() {
  const { site } = useApp();
  const brand = site?.brand || {};
  const contact = site?.contact || {};
  const socials = site?.socials || [];
  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#03050d]/85 backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-5 py-12 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3 mb-4">
            <LampMark className="w-10 h-10" />
            <div>
              <div className="font-black text-lg">{brand.name || "گروه علمی چراغ"}</div>
              <div className="text-[10px] tracking-[0.35em] text-[#f5c56b]/80" dir="ltr">
                {brand.latin || "CHERAGH"}
              </div>
            </div>
          </div>
          <p className="text-sm leading-7 text-white/60 max-w-md">{brand.slogan || "چراغ؛ روزنه‌ای از نور، به وسعت کیهان"}</p>
          <p className="mt-2 text-xs text-white/40">{brand.message}</p>
        </div>
        <div>
          <div className="text-sm font-bold text-[#ffe3a8] mb-4">دسترسی سریع</div>
          <ul className="space-y-2.5 text-sm text-white/65">
            <li><Link to="/about" className="hover:text-[#f5c56b]">درباره گروه</Link></li>
            <li><Link to="/events" className="hover:text-[#f5c56b]">رویدادها و تورها</Link></li>
            <li><Link to="/articles" className="hover:text-[#f5c56b]">مقالات علمی</Link></li>
            <li><Link to="/login" className="hover:text-[#f5c56b]">ورود و عضویت</Link></li>
            <li><Link to="/account" className="hover:text-[#f5c56b]">حساب کاربری</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-sm font-bold text-[#ffe3a8] mb-4">ارتباط با ما</div>
          <ul className="space-y-2.5 text-sm text-white/65">
            {contact.phone && <li dir="rtl">تلفن: <span dir="ltr">{contact.phone}</span></li>}
            {contact.email && <li dir="ltr" className="text-left">{contact.email}</li>}
            {contact.address && <li>{contact.address}</li>}
            {contact.hours && <li className="text-white/45 text-xs">{faNum(contact.hours)}</li>}
          </ul>
          <div className="mt-4">
            <div className="text-xs font-bold text-white/70 mb-2">عضویت در کانال‌ها و شبکه‌های اجتماعی</div>
            <div className="flex flex-wrap gap-2">
              {socials.map((s: any, i: number) => {
                const platform = String(s.icon || s.name || "").toLowerCase();
                const Icon = iconFor(platform);
                const href = s.url || "#";
                return (
                  <a
                    key={i}
                    href={href}
                    target={href !== "#" ? "_blank" : undefined}
                    rel="noreferrer"
                    title={s.name}
                    className="w-10 h-10 rounded-xl glass flex items-center justify-center text-white/75 hover:text-[#f5c56b] hover:border-[#f5c56b]/60 border border-white/15 transition"
                  >
                    <Icon />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-white/5 py-5 text-center text-xs text-white/35">
        © {faNum(new Date().getFullYear())} {brand.name || "گروه علمی چراغ"} — تمامی حقوق محفوظ است.
      </div>
    </footer>
  );
}
