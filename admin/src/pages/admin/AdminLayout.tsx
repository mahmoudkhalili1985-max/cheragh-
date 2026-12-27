import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { api } from "../../lib/api";
import { Spinner } from "../../components/ui";
import { LampMark } from "../../components/Nav";
import { faNum, faPrice } from "../../lib/format";
import EventsAdmin from "./EventsAdmin";
import ArticlesAdmin from "./ArticlesAdmin";
import PeopleAdmin from "./PeopleAdmin";
import CancelsAdmin from "./CancelsAdmin";
import ContentAdmin from "./ContentAdmin";

const TABS = [
  { id: "dashboard", label: "نمای کلی", icon: "◈" },
  { id: "events", label: "رویدادها", icon: "◷" },
  { id: "articles", label: "مقالات", icon: "✎" },
  { id: "users", label: "کاربران", icon: "◉" },
  { id: "payments", label: "پرداخت‌ها", icon: "⬡" },
  { id: "content", label: "محتوا", icon: "✦" },
];

export default function AdminLayout() {
  const { user, loading, logout } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState("dashboard");
  const [stats, setStats] = useState<any>(null);

  const loadStats = () => api("/api/admin/stats").then((r) => r.ok && setStats(r));

  useEffect(() => {
    if (!loading && !user) navigate("/login?next=/", { replace: true });
    if (user?.is_admin) loadStats();
  }, [user, loading, navigate]);

  const doLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  if (loading || !user) return <div className="pt-36"><Spinner /></div>;
  if (!user.is_admin) return null;

  return (
    <div className="min-h-screen pt-6 md:pt-8 pb-24 px-4 md:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="glass rounded-2xl md:rounded-full px-4 md:px-5 py-3 mb-6 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <LampMark className="w-9 h-9" />
            <div className="leading-tight">
              <div className="text-sm font-black text-white">گروه علمی چراغ</div>
              <div className="text-[9px] tracking-[0.3em] text-[#f5c56b]/80" dir="ltr">CHERAGH ADMIN</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-white/55 hidden sm:inline" dir="ltr">{user.phone}</span>
            <button onClick={doLogout} className="btn-dark !py-2 !px-4 !text-xs">خروج از حساب</button>
          </div>
        </header>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <div className="chip border-[#f5c56b]/30 bg-[#f5c56b]/10 text-[#ffe3a8] mb-2">پنل مدیریت</div>
            <h1 className="text-2xl font-black">مدیریت گروه علمی چراغ</h1>
          </div>
        </div>

        <div className="grid lg:grid-cols-[220px_1fr] gap-6">
          <aside className="hidden lg:block glass rounded-3xl p-3 h-fit lg:sticky lg:top-28">
            <div className="flex lg:flex-col gap-1 overflow-x-auto">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2 px-4 py-3 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
                    tab === t.id ? "bg-gradient-to-l from-[#f5c56b] to-[#ffe3a8] text-[#1a1204]" : "text-white/70 hover:bg-white/10"
                  }`}
                >
                  <span>{t.icon}</span> {t.label}
                </button>
              ))}
            </div>
          </aside>

          <main className="min-w-0 pb-20 lg:pb-0 overflow-x-hidden">
            {tab === "dashboard" && (
              <div className="space-y-6">
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Stat label="همه رویدادها" value={faNum(stats?.events ?? 0)} sub={`${faNum(stats?.upcoming ?? 0)} رویداد آینده`} />
                  <Stat label="کاربران ثبت‌نام‌شده" value={faNum(stats?.users ?? 0)} sub={`${faNum(stats?.articles ?? 0)} مقاله`} />
                  <Stat label="رزروهای تأییدشده" value={faNum(stats?.confirmed ?? 0)} sub={`از ${faNum(stats?.reservations ?? 0)} رزرو`} />
                  <Stat label="درآمد تأییدشده" value={faPrice(stats?.revenue ?? 0)} sub={stats?.pendingCancels ? `${faNum(stats.pendingCancels)} درخواست لغو در انتظار` : "بدون درخواست لغو"} accent />
                </div>
                <div className="glass rounded-3xl p-6 text-sm leading-8 text-white/65">
                  <div className="font-black text-white mb-2">راهنمای سریع</div>
                  <ul className="list-disc pr-5 space-y-1">
                    <li>برای ساخت رویداد جدید، تور نجومی یا کارگاه، از بخش «مدیریت رویدادها» استفاده کنید.</li>
                    <li>لیست شرکت‌کنندگان هر رویداد و خروجی Excel از همان بخش قابل دریافت است.</li>
                    <li>درخواست‌های لغو رزرو را در بخش «پرداخت‌ها و لغوها» تأیید یا رد کنید؛ تأیید به معنی ثبت بازپرداخت است.</li>
                    <li>عنوان، شعار، داستان گروه، اعضا، شبکه‌های اجتماعی و اطلاعات تماس از بخش «محتوای سایت» قابل ویرایش است.</li>
                    <li>ورود با کد تأیید و پرداخت درگاه در حالت آزمایشی هستند و نقاط اتصال سرویس واقعی در کد سرور مشخص شده‌اند.</li>
                  </ul>
                </div>
              </div>
            )}
            {tab === "events" && <EventsAdmin />}
            {tab === "articles" && <ArticlesAdmin />}
            {tab === "users" && <PeopleAdmin />}
            {tab === "payments" && <CancelsAdmin />}
            {tab === "content" && <ContentAdmin />}
          </main>
        </div>
      </div>

      {/* Mobile bottom navigation (app-like) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#070d1f]/95 backdrop-blur-xl px-1 py-2">
        <div className="flex items-stretch justify-between gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 flex flex-col items-center gap-0.5 px-1 py-1.5 rounded-xl text-[9px] font-bold transition-all ${
                tab === t.id ? "text-[#f5c56b] bg-[#f5c56b]/10" : "text-white/60"
              }`}
            >
              <span className="text-sm">{t.icon}</span>
              <span className="truncate w-full text-center">{t.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className={`rounded-3xl p-5 border ${accent ? "bg-gradient-to-br from-[#f5c56b]/15 to-[#6d3bd4]/15 border-[#f5c56b]/30" : "glass border-white/10"}`}>
      <div className="text-[11px] text-white/55 mb-2">{label}</div>
      <div className="text-xl font-black text-[#ffe3a8] leading-8">{value}</div>
      {sub && <div className="text-[11px] text-white/45 mt-1">{sub}</div>}
    </div>
  );
}
