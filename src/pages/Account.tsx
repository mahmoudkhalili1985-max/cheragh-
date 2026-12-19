import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { useApp } from "../context/AppContext";
import { Alert, MockBadge, Spinner, StatusBadge } from "../components/ui";
import { faDate, faDateTime, faNum, faPrice, faDateShort } from "../lib/format";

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

const PLANETS = [
  { key: "mercury", name: "عطارد", img: "/textures/planet_mercury.jpg" },
  { key: "venus", name: "زهره", img: "/textures/planet_venus_atmosphere.jpg" },
  { key: "earth", name: "زمین", img: "/textures/earth.jpg" },
  { key: "mars", name: "مریخ", img: "/textures/planet_mars.jpg" },
  { key: "jupiter", name: "مشتری", img: "/textures/planet_jupiter.jpg" },
  { key: "saturn", name: "زحل", img: "/textures/planet_saturn.jpg" },
  { key: "uranus", name: "اورانوس", img: "/textures/planet_uranus.jpg" },
  { key: "neptune", name: "نپتون", img: "/textures/planet_neptune.jpg" },
  { key: "moon", name: "ماه", img: "/textures/moon.jpg" },
];

export default function Account() {
  const { user, refreshUser, logout, site } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<number | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [avatarPlanet, setAvatarPlanet] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [sheba, setSheba] = useState("");
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [tab, setTab] = useState<"all" | "active" | "past">("all");

  const load = async () => {
    setLoading(true);
    const r = await api("/api/reservations/mine");
    if (r.ok) setReservations(r.reservations || []);
    setLoading(false);
  };

  useEffect(() => {
    if (!user) {
      navigate("/login?next=/account", { replace: true });
      return;
    }
    setFirst(user.first_name || "");
    setLast(user.last_name || "");
    setAvatarPlanet(user.avatar_planet || "");
    setCardNumber(user.card_number || "");
    setSheba(user.sheba || "");
    load();
  }, [user, navigate]);

  useEffect(() => {
    const rid = params.get("receipt") || params.get("failed");
    if (rid && user) openDetail(Number(rid));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const openDetail = async (id: number) => {
    setOpenId(id);
    setDetail(null);
    setReason("");
    setError("");
    setDetailLoading(true);
    const r = await api(`/api/reservations/${id}`);
    if (r.ok) setDetail(r.reservation);
    setDetailLoading(false);
  };

  const saveProfile = async () => {
    setSaved("");
    const r = await api("/api/auth/profile", { method: "PUT", body: { first_name: first, last_name: last, avatar_planet: avatarPlanet, card_number: cardNumber, sheba: sheba } });
    if (r.ok) {
      await refreshUser();
      setSaved("اطلاعات پروفایل ذخیره شد.");
      load();
    }
  };

  const retryPay = async (id: number) => {
    const r = await api(`/api/reservations/${id}/pay`, { method: "POST" });
    if (r.ok && r.payUrl) navigate(r.payUrl);
    else {
      setError(r.error || "خطا در اتصال به درگاه");
      openDetail(id);
    }
  };

  const requestCancel = async (id: number) => {
    setError("");
    if (detail?.reservation?.status === "pending_payment") {
      if (!confirm("این رزرو پرداخت نشده است. لغو شود؟")) return;
    }
    setCancelling(true);
    const r = await api(`/api/reservations/${id}/cancel`, { method: "POST", body: { reason } });
    setCancelling(false);
    if (!r.ok) {
      setError(r.error || "خطا در ثبت درخواست لغو");
      return;
    }
    await load();
    openDetail(id);
  };

  if (!user) return null;

  const filtered = reservations.filter((r) => {
    if (tab === "all") return true;
    if (tab === "active") return r.status === "confirmed" || r.status === "pending_payment";
    return r.status === "cancelled" || r.status === "expired";
  });

  const failed = params.get("failed");
  const receipt = params.get("receipt");

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <div className="chip border-[#f5c56b]/30 bg-[#f5c56b]/10 text-[#ffe3a8] mb-3">حساب کاربری</div>
            <div className="flex items-center gap-3">
              {user.avatar_planet && PLANET_IMG[user.avatar_planet] && (
                <img src={PLANET_IMG[user.avatar_planet]} alt="" className="w-12 h-12 rounded-full object-cover border-2 border-[#f5c56b]/40" />
              )}
              <h1 className="text-2xl md:text-3xl font-black">سلام {user.first_name ? user.first_name : "همراه"} ✦</h1>
            </div>
            <p className="text-xs text-white/50 mt-2">شماره تأییدشده: <span dir="ltr">{faNum(user.phone)}</span> · عضویت از {faDateShort(user.created_at)}</p>
          </div>
          <div className="flex gap-2">
            {user.is_admin && <Link to="/admin" className="btn-ghost !py-2.5 !text-xs">پنل مدیریت</Link>}
            <button onClick={async () => { await logout(); navigate("/"); }} className="btn-dark !py-2.5 !text-xs">خروج از حساب</button>
          </div>
        </div>

        {receipt && (
          <div className="mb-6">
            <Alert type="success">پرداخت شما با موفقیت تأیید شد و کد رهگیری صادر شد. جزئیات رسید در پایین نمایش داده شده است.</Alert>
          </div>
        )}
        {failed && (
          <div className="mb-6">
            <Alert type="warn">پرداخت ناموفق بود یا لغو شد. می‌توانید از بخش «رزروهای من» دوباره پرداخت را انجام دهید.</Alert>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Profile */}
          <div className="lg:col-span-1 space-y-6">
            <div className="glass rounded-3xl p-6">
              <h2 className="font-black mb-5">اطلاعات شخصی</h2>
              <div className="space-y-3">
                <div>
                  <label className="label">نام</label>
                  <input className="field" value={first} onChange={(e) => setFirst(e.target.value)} placeholder="نام شما" />
                </div>
                <div>
                  <label className="label">نام خانوادگی</label>
                  <input className="field" value={last} onChange={(e) => setLast(e.target.value)} placeholder="نام خانوادگی" />
                </div>
                <div>
                  <label className="label">شماره موبایل (تأییدشده)</label>
                  <input className="field opacity-60" dir="ltr" value={user.phone} disabled />
                </div>
                <div>
                  <label className="label">تصویر پروفایل (انتخاب از سیارات)</label>
                  <div className="grid grid-cols-5 gap-2 mt-2">
                    {PLANETS.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setAvatarPlanet(p.key)}
                        className={`relative rounded-xl overflow-hidden border-2 transition ${avatarPlanet === p.key ? "border-[#f5c56b]" : "border-white/10 hover:border-white/30"}`}
                        title={p.name}
                      >
                        <img src={p.img} alt={p.name} className="w-full aspect-square object-cover" />
                        <span className="absolute bottom-0 inset-x-0 text-[9px] text-center bg-black/50 py-0.5">{p.name}</span>
                      </button>
                    ))}
                  </div>
                  {avatarPlanet && (
                    <button type="button" onClick={() => setAvatarPlanet("")} className="text-[11px] text-white/50 underline mt-2">پاک کردن انتخاب</button>
                  )}
                </div>
                <div>
                  <label className="label">شماره کارت (برای بازپرداخت)</label>
                  <input className="field" dir="ltr" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} placeholder="6037-xxxx-xxxx-xxxx" />
                </div>
                <div>
                  <label className="label">شماره شبا (برای بازپرداخت)</label>
                  <input className="field" dir="ltr" value={sheba} onChange={(e) => setSheba(e.target.value)} placeholder="IRxxxxxxxxxxxxxxxxxxxxxxxx" />
                </div>
                <div className="text-xs text-white/50">تاریخ عضویت: {faDate(user.created_at)}</div>
                {saved && <Alert type="success">{saved}</Alert>}
                <button onClick={saveProfile} className="btn-gold w-full !py-2.5 !text-xs">ذخیره تغییرات</button>
              </div>
            </div>

            <div className="glass rounded-3xl p-6">
              <h2 className="font-black mb-3 text-sm">قوانین لغو و بازپرداخت</h2>
              <p className="text-xs leading-7 text-white/60">{site?.cancelPolicy?.text || "لغو رزرو تا پیش از مهلت تعیین‌شده هر رویداد مجاز است."}</p>
            </div>
          </div>

          {/* Reservations */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
              <h2 className="font-black text-lg">رزروهای من</h2>
              <div className="glass rounded-full p-1 flex text-[11px]">
                {[
                  { v: "all", l: "همه" },
                  { v: "active", l: "فعال" },
                  { v: "past", l: "لغوشده / منقضی" },
                ].map((t) => (
                  <button key={t.v} onClick={() => setTab(t.v as any)} className={`px-4 py-1.5 rounded-full font-bold ${tab === t.v ? "bg-white/15 text-[#ffe3a8]" : "text-white/55"}`}>
                    {t.l}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <Spinner />
            ) : filtered.length === 0 ? (
              <div className="glass rounded-3xl p-10 text-center text-white/55 text-sm">
                هنوز رزروی ثبت نکرده‌اید. <Link to="/events" className="text-[#f5c56b] underline">مشاهده رویدادها</Link>
              </div>
            ) : (
              <div className="space-y-4">
                {filtered.map((r) => {
                  const ev = r.event || {};
                  return (
                    <div key={r.id} className={`glass rounded-3xl p-5 ${openId === r.id ? "border-[#f5c56b]/40" : ""}`}>
                      <div className="flex gap-4">
                        <img src={ev.cover} alt="" className="w-24 h-24 md:w-28 md:h-24 rounded-2xl object-cover shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <StatusBadge status={r.status} />
                            <StatusBadge status={r.payment_status} />
                            {r.tracking_code && <span className="chip bg-[#f5c56b]/10 border-[#f5c56b]/30 text-[#ffe3a8]" dir="ltr">{r.tracking_code}</span>}
                          </div>
                          <Link to={`/events/${ev.slug}`} className="font-bold text-sm md:text-base leading-7 hover:text-[#ffe3a8] block">{ev.title || "رویداد"}</Link>
                          <div className="text-xs text-white/55 mt-1">{faDateTime(ev.starts_at)} · {faNum(r.quantity)} نفر · {faPrice(r.total_amount)}</div>
                          <div className="flex flex-wrap gap-2 mt-3">
                            <button onClick={() => (openId === r.id ? setOpenId(null) : openDetail(r.id))} className="btn-dark !py-1.5 !px-4 !text-[11px]">
                              {openId === r.id ? "بستن" : "جزئیات و رسید"}
                            </button>
                            {r.status === "pending_payment" && (
                              <button onClick={() => retryPay(r.id)} className="btn-gold !py-1.5 !px-4 !text-[11px]">پرداخت / تلاش مجدد</button>
                            )}
                            {(r.status === "confirmed" || r.status === "pending_payment") && (
                              <button onClick={() => openDetail(r.id)} className="btn-danger !py-1.5 !px-4 !text-[11px]">لغو رزرو</button>
                            )}
                          </div>
                        </div>
                      </div>

                      {openId === r.id && (
                        <div className="mt-5 pt-5 border-t border-white/10">
                          {detailLoading || !detail ? (
                            <div className="text-xs text-white/50 py-4 text-center">در حال بارگذاری...</div>
                          ) : (
                            <DetailPanel
                              detail={detail}
                              error={error}
                              reason={reason}
                              setReason={setReason}
                              cancelling={cancelling}
                              onCancel={() => requestCancel(r.id)}
                              onRetryPay={() => retryPay(r.id)}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailPanel({ detail, error, reason, setReason, cancelling, onCancel, onRetryPay }: any) {
  const ev = detail.event || {};
  const pay = detail.payment;
  const cq = detail.cancel_quote;
  const cr = detail.cancel_request;
  const [qr, setQr] = useState<any>(null);

  useEffect(() => {
    setQr(null);
    if (detail.status !== "confirmed") return;
    let alive = true;
    api(`/api/reservations/${detail.id}/qr`).then((r) => {
      if (alive && r.ok) setQr(r);
    });
    return () => {
      alive = false;
    };
  }, [detail.id, detail.status]);

  return (
    <div className="grid md:grid-cols-2 gap-5 text-xs">
      <div className="space-y-2.5">
        <div className="font-black text-sm text-[#ffe3a8] mb-2">رسید رزرو</div>
        {detail.tracking_code && <Line l="کد رهگیری" v={<span dir="ltr" className="font-bold">{detail.tracking_code}</span>} />}
        <Line l="رویداد" v={ev.title} />
        <Line l="تاریخ برگزاری" v={faDateTime(ev.starts_at)} />
        <Line l="محل" v={ev.is_online ? "آنلاین" : ev.location_name} />
        <Line l="تعداد نفرات" v={`${faNum(detail.quantity)} نفر`} />
        <Line l="مبلغ کل" v={faPrice(detail.total_amount)} />
        <Line l="تاریخ ثبت" v={faDateTime(detail.created_at)} />
        {pay?.ref_id && <Line l="شناسه پرداخت" v={<span dir="ltr">{pay.ref_id}</span>} />}
        {detail.participants?.length > 0 && <Line l="شرکت‌کنندگان" v={detail.participants.filter(Boolean).join("، ") || "—"} />}
        {pay?.gateway === "mock" && <div className="pt-1"><MockBadge /></div>}
      </div>
      <div className="space-y-3">
        {detail.status === "confirmed" && (
          <div className="rounded-2xl bg-white/[0.03] border border-[#f5c56b]/25 p-4 text-center">
            <div className="font-black text-sm text-[#ffe3a8] mb-1">بلیط ورود (QR)</div>
            <p className="text-[10px] text-white/50 leading-5 mb-3">
              با اسکن این کد با دوربین گوشی، نام رزروکننده، کد رهگیری و نام شرکت‌کنندگان نمایش داده می‌شود.
            </p>
            {qr?.svg ? (
              <img src={qr.svg} alt="QR بلیط" className="mx-auto w-44 h-44 rounded-xl bg-white p-2" />
            ) : (
              <div className="text-[11px] text-white/45 py-12">در حال ساخت کد...</div>
            )}
            {qr?.content && (
              <div className="mt-3 text-right text-[10px] text-white/55 leading-5 whitespace-pre-line bg-white/[0.03] border border-white/10 rounded-xl p-2.5">{qr.content}</div>
            )}
          </div>
        )}

        {detail.status === "confirmed" && (
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
            <div className="font-black text-sm text-[#ffe3a8] mb-2">لغو رزرو و بازپرداخت</div>
            {cr ? (
              <div className="space-y-2">
                <Line l="وضعیت درخواست لغو" v={<StatusBadge status={cr.status} />} />
                <Line l="دلیل" v={cr.reason || "—"} />
                <Line l="مبلغ کسرشده" v={faPrice(cr.fee_amount)} />
                <Line l="مبلغ قابل استرداد" v={faPrice(cr.refund_amount)} />
                {cr.refund_tracking && <Line l="شماره پیگیری بازپرداخت" v={<span dir="ltr">{cr.refund_tracking}</span>} />}
                {cr.admin_note && <Line l="توضیح مدیر" v={cr.admin_note} />}
              </div>
            ) : cq?.allowed ? (
              <>
                <div className="space-y-2 mb-3">
                  <Line l="مهلت مجاز لغو تا" v={faDateTime(cq.deadline)} />
                  <Line l="جریمه لغو" v={`${faNum(cq.feePercent)}٪ — ${faPrice(cq.fee)}`} />
                  <Line l="مبلغ قابل استرداد" v={<span className="text-emerald-300 font-bold">{faPrice(cq.refund)}</span>} />
                </div>
                <textarea className="field !text-xs mb-2" rows={2} placeholder="دلیل لغو (اختیاری)" value={reason} onChange={(e: any) => setReason(e.target.value)} />
                {error && <div className="mb-2"><Alert>{error}</Alert></div>}
                <button onClick={onCancel} disabled={cancelling} className="btn-danger w-full !py-2 !text-xs">
                  {cancelling ? "در حال ثبت..." : "ثبت درخواست لغو"}
                </button>
                <p className="text-[10px] text-white/40 mt-2 leading-5">ثبت درخواست به معنی لغو قطعی نیست؛ پس از بررسی مدیر، بازپرداخت انجام و نتیجه اینجا نمایش داده می‌شود.</p>
              </>
            ) : (
              <div className="text-white/55 leading-6">مهلت مجاز لغو این رزرو (تا {faNum(ev.cancel_deadline_hours)} ساعت قبل از شروع) به پایان رسیده است.</div>
            )}
          </div>
        )}

        {detail.status === "pending_payment" && (
          <div className="rounded-2xl bg-amber-400/[0.06] border border-amber-400/25 p-4 space-y-3">
            <div className="text-amber-100 leading-6">این رزرو در انتظار پرداخت است. جای شما تا پایان مهلت (۳۰ دقیقه از ثبت رزرو) رزرو شده است.</div>
            {error && <Alert>{error}</Alert>}
            <div className="flex gap-2">
              <button onClick={onRetryPay} className="btn-gold !py-2 !text-xs flex-1">پرداخت آنلاین</button>
              <button onClick={onCancel} disabled={cancelling} className="btn-danger !py-2 !text-xs">لغو رزرو</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Line({ l, v }: { l: string; v: any }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-white/45 shrink-0">{l}</span>
      <span className="text-white/85 text-left leading-6">{v}</span>
    </div>
  );
}
