import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { faDateTime, faNum } from "../lib/format";
import { Spinner } from "../components/ui";

export default function Ticket() {
  const { token } = useParams();
  const [ticket, setTicket] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api(`/api/ticket/${token}`).then((r) => {
      if (r.ok) setTicket(r.ticket);
      else setError(r.error || "این بلیط معتبر نیست.");
      setLoading(false);
    });
  }, [token]);

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 px-5">
      <div className="mx-auto max-w-lg">
        {loading ? (
          <Spinner />
        ) : error || !ticket ? (
          <div className="glass-strong rounded-3xl p-8 text-center border-rose-400/25">
            <div className="text-4xl mb-3">✕</div>
            <div className="font-black text-lg text-rose-200 mb-2">بلیط معتبر نیست</div>
            <p className="text-xs leading-6 text-white/55">{error || "کد اسکن‌شده پیدا نشد."}</p>
            <Link to="/" className="btn-ghost !py-2.5 !text-xs mt-5">بازگشت به سایت</Link>
          </div>
        ) : (
          <div className="glass-strong rounded-3xl overflow-hidden border-emerald-400/25">
            <div className="bg-gradient-to-l from-emerald-500/15 via-[#f5c56b]/10 to-transparent px-6 py-5 border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#f5c56b] mb-1">بلیط رویداد چراغ</div>
                <div className="font-black text-lg text-emerald-200">✓ بلیط معتبر است</div>
              </div>
              <span className="chip bg-emerald-400/15 border-emerald-400/30 text-emerald-200">تأیید شده</span>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <div className="text-[11px] text-white/45 mb-1">رویداد</div>
                <div className="font-bold text-base leading-7">{ticket.event?.title || "—"}</div>
                <div className="text-xs text-white/55 mt-1">{faDateTime(ticket.event?.starts_at)}</div>
                {ticket.event?.location_name && (
                  <div className="text-xs text-white/55 mt-1">{ticket.event.location_name}</div>
                )}
              </div>

              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2.5 text-xs">
                <Row l="نام رزروکننده" v={ticket.buyer_name || "—"} />
                <Row l="شماره موبایل" v={<span dir="ltr">{faNum(ticket.buyer_phone || "") || "—"}</span>} />
                <Row l="کد رهگیری" v={<span dir="ltr" className="font-bold">{ticket.tracking_code || "—"}</span>} />
                <Row l="تعداد نفرات" v={`${faNum(ticket.quantity)} نفر`} />
                {ticket.confirmed_at && <Row l="زمان پرداخت" v={faDateTime(ticket.confirmed_at)} />}
              </div>

              <div>
                <div className="text-[11px] text-white/45 mb-2">نام شرکت‌کنندگان</div>
                {ticket.participants?.length > 0 ? (
                  <ul className="space-y-1.5">
                    {ticket.participants.map((p: string, i: number) => (
                      <li key={i} className="flex items-center gap-2 rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2 text-xs text-white/85">
                        <span className="w-5 h-5 rounded-full bg-[#f5c56b]/15 text-[#f5c56b] flex items-center justify-center text-[10px] font-black shrink-0">
                          {faNum(i + 1)}
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-xs text-white/50 leading-6">
                    بلیط فقط برای خود رزروکننده ({ticket.buyer_name || "—"}) صادر شده است.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ l, v }: { l: string; v: any }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-white/45 shrink-0">{l}</span>
      <span className="text-white/90 text-left leading-6">{v}</span>
    </div>
  );
}
