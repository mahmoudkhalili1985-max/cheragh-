import { useState, useRef, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { useApp } from "../context/AppContext";
import { Alert, MockBadge } from "../components/ui";
import { LampMark } from "../components/Nav";
import { enDigits, faNum } from "../lib/format";

export default function Login() {
  const { user, refreshUser } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") || "/";
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);
  const otpRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user && step === "phone") navigate(next, { replace: true });
  }, [user, next, navigate, step]);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setInterval(() => setTimer((v) => v - 1), 1000);
    return () => clearInterval(t);
  }, [timer]);

  const requestOtp = async () => {
    setError("");
    const clean = enDigits(phone).replace(/[^0-9]/g, "");
    if (!/^09\d{9}$/.test(clean)) {
      setError("شماره موبایل را به شکل ۰۹۱۲۱۲۳۴۵۶۷ وارد کنید.");
      return;
    }
    setLoading(true);
    const r = await api("/api/auth/request-otp", { method: "POST", body: { phone: clean } });
    setLoading(false);
    if (!r.ok) {
      setError(r.error || "خطا");
      return;
    }
    setPhone(clean);
    setDevCode(r.devCode || "");
    setStep("otp");
    setTimer(60);
    setTimeout(() => otpRef.current?.focus(), 100);
  };

  const verify = async () => {
    setError("");
    if (code.length !== 5) {
      setError("کد تأیید ۵ رقمی را کامل وارد کنید.");
      return;
    }
    setLoading(true);
    const r = await api("/api/auth/verify-otp", { method: "POST", body: { phone, code } });
    setLoading(false);
    if (!r.ok) {
      setError(r.error || "خطا");
      return;
    }
    if (!r.user?.is_admin) {
      setError("این شماره دسترسی مدیر ندارد. با شماره مدیر وارد شوید.");
      return;
    }
    await refreshUser();
    navigate(next, { replace: true });
  };

  return (
    <div className="min-h-screen py-16 px-5 flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <LampMark className="w-11 h-11" />
          <div className="leading-tight">
            <div className="font-black text-white">گروه علمی چراغ</div>
            <div className="text-[10px] tracking-[0.3em] text-[#f5c56b]/80" dir="ltr">CHERAGH ADMIN</div>
          </div>
        </div>
        <div className="glass-strong rounded-[2rem] p-7 md:p-9 border-[#f5c56b]/25">
          <div className="text-center mb-7">
            <div className="chip border-[#f5c56b]/30 bg-[#f5c56b]/10 text-[#ffe3a8] mb-4">ورود مدیر</div>
            <h1 className="text-2xl font-black mb-2">{step === "phone" ? "ورود به پنل مدیریت" : "کد تأیید را وارد کنید"}</h1>
            <p className="text-xs leading-6 text-white/55">
              {step === "phone" ? (
                <>شماره موبایل مدیر را وارد کنید. نمونه آزمایشی: <span dir="ltr" className="text-[#ffe3a8] font-bold">09120000000</span></>
              ) : (
                <>کد ۵ رقمی به شماره <span dir="ltr" className="text-[#ffe3a8] font-bold">{faNum(phone)}</span> ارسال شد.</>
              )}
            </p>
          </div>

          {step === "phone" ? (
            <div className="space-y-4">
              <div>
                <label className="label">شماره موبایل</label>
                <input
                  dir="ltr"
                  inputMode="tel"
                  autoFocus
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && requestOtp()}
                  className="field text-center tracking-[0.2em] text-lg"
                  placeholder="09120000000"
                />
              </div>
              {error && <Alert>{error}</Alert>}
              <button onClick={requestOtp} disabled={loading} className="btn-gold w-full">
                {loading ? "در حال ارسال..." : "دریافت کد تأیید"}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs leading-6 text-amber-100">
                <div className="flex items-center gap-2 mb-1"><MockBadge /> سرویس پیامک هنوز متصل نیست</div>
                کد در حالت آزمایشی به‌جای پیامک، از سرور برگردانده می‌شود:
                <button onClick={() => setCode(devCode)} className="font-black tracking-[0.3em] text-[#ffe3a8] underline mr-1" dir="ltr">
                  {devCode}
                </button>
              </div>
              <div>
                <label className="label">کد تأیید</label>
                <input
                  ref={otpRef}
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={5}
                  value={code}
                  onChange={(e) => setCode(enDigits(e.target.value).replace(/[^0-9]/g, "").slice(0, 5))}
                  onKeyDown={(e) => e.key === "Enter" && verify()}
                  className="field text-center tracking-[0.6em] text-2xl font-black"
                  placeholder="-----"
                />
              </div>
              {error && <Alert>{error}</Alert>}
              <button onClick={verify} disabled={loading} className="btn-gold w-full">
                {loading ? "در حال بررسی..." : "ورود به پنل"}
              </button>
              <div className="flex items-center justify-between text-xs text-white/55">
                <button onClick={() => { setStep("phone"); setCode(""); setError(""); }} className="hover:text-[#f5c56b]">تغییر شماره</button>
                <button disabled={timer > 0} onClick={requestOtp} className={`${timer > 0 ? "opacity-50" : "hover:text-[#f5c56b]"}`}>
                  {timer > 0 ? `ارسال مجدد کد تا ${faNum(timer)} ثانیه` : "ارسال مجدد کد"}
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-[11px] leading-6 text-white/40">
            این نسخه مستقل پنل مدیریت است و داده‌های آزمایشی مخصوص خود را دارد.
          </p>
        </div>
      </div>
    </div>
  );
}
