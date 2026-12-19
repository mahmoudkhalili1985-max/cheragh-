const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function faNum(v: number | string | null | undefined): string {
  if (v === null || v === undefined) return "";
  return String(v).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

export function faPrice(t: number | null | undefined): string {
  if (!t) return "رایگان";
  return faNum(t.toLocaleString("en-US")) + " تومان";
}

export function enDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export function faDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "full" }).format(d);
  } catch {
    return d.toLocaleDateString("fa-IR");
  }
}

export function faDateShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" }).format(d);
  } catch {
    return d.toLocaleDateString("fa-IR");
  }
}

export function faTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(d);
  } catch {
    return "";
  }
}

export function faDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return `${faDateShort(iso)} — ساعت ${faTime(iso)}`;
}

export const STATUS_FA: Record<string, string> = {
  pending_payment: "در انتظار پرداخت",
  confirmed: "تأیید شده",
  cancelled: "لغو شده",
  expired: "منقضی شده",
  unpaid: "پرداخت نشده",
  paid: "پرداخت شده",
  failed: "ناموفق",
  refunded: "بازپرداخت شده",
  pending: "در انتظار بررسی",
  approved: "تأیید شده",
  rejected: "رد شده",
  success: "موفق",
  draft: "پیش‌نویس",
  published: "منتشر شده",
};

export function statusColor(status: string): string {
  switch (status) {
    case "confirmed":
    case "paid":
    case "approved":
    case "success":
    case "published":
      return "bg-emerald-400/15 text-emerald-300 border-emerald-400/30";
    case "pending_payment":
    case "unpaid":
    case "pending":
      return "bg-amber-400/15 text-amber-300 border-amber-400/30";
    case "cancelled":
    case "failed":
    case "rejected":
    case "expired":
      return "bg-rose-400/15 text-rose-300 border-rose-400/30";
    case "refunded":
      return "bg-sky-400/15 text-sky-300 border-sky-400/30";
    default:
      return "bg-white/10 text-white/70 border-white/20";
  }
}

/** convert ISO to value for datetime-local input in local time */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
