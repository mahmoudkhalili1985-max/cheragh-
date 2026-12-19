import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { Alert, MockBadge, Spinner, StatusBadge } from "../components/ui";
import { faDateTime, faNum, faPrice } from "../lib/format";

export default function Pay() {
  const { authority } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<"" | "success" | "fail">("");
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/api/pay/${authority}`).then((r) => {
      if (r.ok) setData(r);
      else setError(r.error || "تراکنش پیدا نشد");
      setLoading(false);
    });
  }, [authority]);

  const pay = async (result: "success" | "fail") => {
    setProcessing(result);
    setError("");
    const r = await api(`/api/pay/${authority}/callback`, { method: "POST", body: { result } });
    setProcessing("");
    if (!r.ok) {
      setError(r.error || "خطا در تأیید تراکنش");
      return;
    }
    if (result === "success") navigate(`/account?receipt=${r.reservation_id || data.reservation.id}`, { replace: true });
    else navigate(`/account?failed=${data.reservation.id}`, { replace: true });
  };

  if (loading) return <div className="pt-36"><Spinner /></div>;
  if (!data) return <div className="pt-40 text-center text-white/60">{error || "تراکنش پیدا نشد"} — <a href="/account" className="text-[#f5c56b] underline">حساب کاربری</a></div>;

  const { payment, reservation, event } = data;
  const done = payment.status !== "pending";

  return (
    <div className="min-h-screen pt-32 pb-24 px-5 flex items-center justify-center aurora-bg">
      <div className="w-full max-w-lg">
        <div className="glass-strong rounded-[2rem] overflow-hidden border-[#f5c56b]/25">
          <div className="bg-gradient-to-l from-[#f5c56b]/20 via-[#6d3bd4]/20 to-[#38e8d8]/10 px-7 py-5 flex items-center justify-between border-b border-white/10">
            <div>
              <div className="text-[10px] tracking-[0.3em] text-[#f5c56b]" dir="ltr">CHERAGH PAY</div>
              <div className="font-black text-lg mt-1">درگاه پرداخت آزمایشی</div>
            </div>
            <MockBadge />
          </div>

          <div className="p-7">
            <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-4 py-3 text-[11px] leading-6 text-amber-100/85 mb-6">
              این صفحه شبیه‌ساز درگاه بانکی است و هیچ پرداخت واقعی انجام نمی‌شود. برای اتصال درگاه واقعی ایرانی (مانند زرین‌پال یا زیبال)، کد سرور در نقطه callback با API درگاه جایگزین می‌شود.
            </div>

            <div className="space-y-3 text-sm">
              <Row label="رویداد" value={event?.title || "—"} />
              <Row label="تاریخ برگزاری" value={faDateTime(event?.starts_at)} />
              <Row label="تعداد نفرات" value={`${faNum(reservation.quantity)} نفر`} />
              <Row label="شماره سفارش" value={`#${faNum(reservation.id)}`} />
              <div className="border-t border-white/10 pt-3 flex items-center justify-between">
                <span className="text-white/65">مبلغ قابل پرداخت</span>
                <span className="text-2xl font-black text-[#ffe3a8]">{faPrice(payment.amount)}</span>
              </div>
            </div>

            {done ? (
              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white/60">وضعیت تراکنش</span>
                  <StatusBadge status={payment.status} />
                </div>
                {payment.ref_id && <Row label="شناسه مرجع" value={<span dir="ltr">{payment.ref_id}</span>} />}
                <button onClick={() => navigate(`/account?receipt=${reservation.id}`)} className="btn-gold w-full mt-2">مشاهده در حساب کاربری</button>
              </div>
            ) : (
              <>
                {error && <div className="mt-4"><Alert>{error}</Alert></div>}
                <div className="grid grid-cols-2 gap-3 mt-7">
                  <button onClick={() => pay("success")} disabled={!!processing} className="btn-gold w-full">
                    {processing === "success" ? "در حال پردازش..." : "پرداخت موفق (آزمایشی)"}
                  </button>
                  <button onClick={() => pay("fail")} disabled={!!processing} className="btn-danger w-full">
                    {processing === "fail" ? "..." : "انصراف از پرداخت"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
        <p className="text-center text-[11px] text-white/40 mt-4">پس از پرداخت، نتیجه به‌صورت سمت سرور اعتبارسنجی و کد رهگیری یکتا صادر می‌شود.</p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: any }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-white/55 shrink-0 text-xs">{label}</span>
      <span className="text-white/90 text-left text-xs leading-6">{value}</span>
    </div>
  );
}
