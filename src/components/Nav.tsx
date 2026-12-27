import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";

const PLANET_IMG: Record<string, string> = {
  mercury: "/textures/planet_mercury.jpg",
  venus: "/textures/planet_venus_atmosphere.jpg",
  earth: "/textures/earth.jpg",
  mars: "/textures/planet_mars.jpg",
  jupiter: "/textures/planet_jupiter.jpg",
  saturn: "/textures/planet_saturn.jpg",
  uranus: "/textures/planet_uranus.jpg",
  neptune: "/textures/planet_neptune.jpg",
  moon: "/textures/moon.jpg",
};

export function LampMark({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="24" fill="#f5c56b" opacity="0.12" />
      <path d="M25 17h14M22 47h20" stroke="#f5c56b" strokeWidth="3" strokeLinecap="round" />
      <rect x="26" y="21" width="12" height="22" rx="4" fill="url(#lg)" />
      <circle cx="32" cy="32" r="5" fill="#fff7e0" />
      <path d="M32 22c-4 4-4 16 0 20" stroke="#fff" strokeWidth="1.4" fill="none" opacity="0.7" />
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe3a8" />
          <stop offset="100%" stopColor="#f5c56b" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const links = [
  { to: "/", label: "خانه" },
  { to: "/about", label: "درباره گروه" },
  { to: "/events", label: "رویدادها" },
  { to: "/articles", label: "مقالات علمی" },
];

export default function Nav() {
  const { user, site } = useApp();
  const [open, setOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 768);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const brand = site?.brand || { name: "گروه علمی چراغ", latin: "CHERAGH" };

  return (
    <header className="fixed top-0 inset-x-0 z-50 px-3 md:px-6 pt-3 md:pt-5">
      <nav
        className={`relative mx-auto max-w-6xl rounded-2xl md:rounded-full transition-all duration-500 flex items-center gap-2 px-3 md:px-5 py-2.5 ${
          scrolled ? "glass-strong shadow-[0_10px_40px_-15px_rgba(0,0,0,0.8)]" : "bg-white/[0.03] backdrop-blur-md border border-white/10"
        }`}
        style={{ justifyContent: isDesktop ? "space-between" : "center" }}
      >
        <Link to="/" className="flex items-center gap-2.5 shrink-0 z-10">
          <img src="/logo-light.png" alt="گروه علمی چراغ" className="h-11 md:h-12 w-auto drop-shadow-[0_0_14px_rgba(245,197,107,0.35)] mx-auto block" />
          <span className="leading-tight">
            <span className="block text-sm md:text-base font-black text-white">{brand.name}</span>
            <span className="block text-[9px] md:text-[10px] tracking-[0.3em] text-[#f5c56b]/80" dir="ltr">
              {brand.latin}
            </span>
          </span>
        </Link>

        <div className="hidden lg:flex items-center gap-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              className={({ isActive }) =>
                `px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  isActive ? "text-[#1a1204] bg-gradient-to-l from-[#f5c56b] to-[#ffe3a8]" : "text-white/75 hover:text-white hover:bg-white/10"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-2">
          {user ? (
            <>
              {user.is_admin && (
                <Link to="/admin" className="px-3 py-2 rounded-full text-xs font-bold text-[#f5c56b] border border-[#f5c56b]/40 hover:bg-[#f5c56b]/10">
                  پنل مدیریت
                </Link>
              )}
              <Link to="/account" className="flex items-center gap-2 px-3 py-2 rounded-full text-sm text-white/85 hover:bg-white/10">
                {user.avatar_planet ? (
                  <img src={PLANET_IMG[user.avatar_planet] || ""} alt="" className="w-7 h-7 rounded-full object-cover border border-white/20" />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#f5c56b] to-[#6d3bd4] flex items-center justify-center text-[11px] font-black text-[#1a1204]">
                    {(user.first_name || user.phone || "ک").slice(0, 1)}
                  </span>
                )}
                <span>{user.first_name ? user.first_name : "حساب من"}</span>
              </Link>
            </>
          ) : (
            <Link to="/login" className="px-4 py-2 rounded-full text-sm text-white/80 hover:text-white hover:bg-white/10">
              ورود / عضویت
            </Link>
          )}
          <Link to="/events" className="btn-gold !px-5 !py-2.5 !text-xs">
            رزرو رویداد
          </Link>
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="lg:hidden absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl glass flex items-center justify-center text-white z-10"
          aria-label="منو"
        >
          <div className="space-y-1.5">
            <span className={`block h-0.5 w-5 bg-[#f5c56b] transition-transform ${open ? "translate-y-2 rotate-45" : ""}`} />
            <span className={`block h-0.5 w-5 bg-white transition-opacity ${open ? "opacity-0" : ""}`} />
            <span className={`block h-0.5 w-5 bg-[#f5c56b] transition-transform ${open ? "-translate-y-2 -rotate-45" : ""}`} />
          </div>
        </button>
      </nav>

      {open && (
        <div className="lg:hidden mx-auto max-w-6xl mt-2 glass-strong rounded-2xl p-4 space-y-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              className={({ isActive }) =>
                `block px-4 py-3 rounded-xl text-sm font-medium ${isActive ? "bg-[#f5c56b]/15 text-[#f5c56b]" : "text-white/85"}`
              }
            >
              {l.label}
            </NavLink>
          ))}
          <div className="h-px bg-white/10 my-2" />
          {user ? (
            <>
              <Link to="/account" className="block px-4 py-3 rounded-xl text-sm text-white/85">
                حساب کاربری
              </Link>
              {user.is_admin && (
                <Link to="/admin" className="block px-4 py-3 rounded-xl text-sm text-[#f5c56b]">
                  پنل مدیریت
                </Link>
              )}
            </>
          ) : (
            <Link to="/login" className="block px-4 py-3 rounded-xl text-sm text-white/85">
              ورود / عضویت
            </Link>
          )}
          <Link to="/events" className="btn-gold w-full mt-2">
            رزرو رویداد
          </Link>
        </div>
      )}
    </header>
  );
}
