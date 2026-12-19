import { useEffect, useRef, useState, ReactNode } from "react";
import { faNum, statusColor, STATUS_FA } from "../lib/format";

export function Reveal({ children, className = "" }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  // every box fades in when it enters the screen and fades out as it leaves,
  // so the next section becomes clear in its place
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.opacity = "1";
      return;
    }
    const update = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // stay fully clear through the screen; fade only near the very edge
      const m = vh * 0.09;
      const edge = Math.min((vh - r.top) / m, r.bottom / m, 1);
      const t = Math.max(0, Math.min(1, edge));
      const e = t * t * (3 - 2 * t);
      el.style.opacity = String(0.2 + 0.8 * e);
      el.style.transform = `translateY(${(1 - e) * 16}px)`;
      el.style.filter = e < 0.995 ? `blur(${(1 - e) * 2}px)` : "none";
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

  return (
    <div ref={ref} className={`reveal ${className}`} style={{ opacity: 0 }}>
      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`chip ${statusColor(status)}`}>{STATUS_FA[status] || status}</span>;
}

export function Spinner({ label = "در حال بارگذاری..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 text-white/60">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-2 border-[#f5c56b]/20" />
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#f5c56b] animate-spin" />
      </div>
      <div className="text-sm">{label}</div>
    </div>
  );
}

export function Alert({ type = "error", children }: { type?: "error" | "success" | "info" | "warn"; children: ReactNode }) {
  const cls =
    type === "success"
      ? "bg-emerald-400/10 border-emerald-400/30 text-emerald-200"
      : type === "info"
        ? "bg-sky-400/10 border-sky-400/30 text-sky-200"
        : type === "warn"
          ? "bg-amber-400/10 border-amber-400/30 text-amber-200"
          : "bg-rose-400/10 border-rose-400/30 text-rose-200";
  return <div className={`rounded-xl border px-4 py-3 text-sm leading-6 ${cls}`}>{children}</div>;
}

export function MockBadge() {
  return (
    <span className="chip bg-amber-400/15 text-amber-200 border-amber-400/30" title="درگاه پرداخت هنوز به بانک متصل نیست">
      درگاه آزمایشی
    </span>
  );
}

/** minimal markdown-like renderer for article/event content: ## headings, paragraphs */
export function RichText({ text }: { text: string }) {
  const blocks = (text || "").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="prose-fa">
      {blocks.map((b, i) => {
        if (b.startsWith("## ")) return <h2 key={i}>{b.slice(3)}</h2>;
        if (b.startsWith("# ")) return <h2 key={i}>{b.slice(2)}</h2>;
        return (
          <p key={i}>
            {b.split("\n").map((line, j) => (
              <span key={j}>
                {line}
                {j < b.split("\n").length - 1 && <br />}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export function MapLink({ lat, lng, label }: { lat?: number | null; lng?: number | null; label?: string }) {
  if (lat == null || lng == null) return null;
  return (
    <a
      href={`https://www.google.com/maps?q=${lat},${lng}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 text-sm text-[#38e8d8] hover:underline"
    >
      <span>◈</span> مشاهده موقعیت روی نقشه {label ? `(${label})` : ""}
    </a>
  );
}

export function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const diff = new Date(to).getTime() - now;
  if (diff <= 0) return null;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  return (
    <span className="chip bg-[#f5c56b]/10 text-[#ffe3a8] border-[#f5c56b]/30">
      {days > 0 ? `${faNum(days)} روز مانده` : `${faNum(Math.max(1, hours))} ساعت مانده`}
    </span>
  );
}
