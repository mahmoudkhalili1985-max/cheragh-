import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { Alert, Spinner, StatusBadge } from "../../components/ui";
import { faDateTime, faNum, faPrice } from "../../lib/format";

export default function CancelsAdmin() {
  const [sub, setSub] = useState<"cancels" | "payments">("cancels");
  const [requests, setRequests] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [eventId, setEventId] = useState("");
  const [loading, setLoading] = useState(false);
  const [refundTracking, setRefundTracking] = useState<Record<number, string>>({});
  const [note, setNote] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState("");

  const loadCancels = async () => {
    setLoading(true);
    const r = await api("/api/admin/cancel-requests");
    if (r.ok) setRequests(r.requests || []);
    setLoading(false);
  };
  const loadPayments = async () => {
    setLoading(true);
    const r = await api(`/api/admin/payments?q=${encodeURIComponent(q)}&status=${status}&event_id=${eventId}`);
    if (r.ok) setPayments(r.payments || []);
    setLoading(false);
  };
  const loadEvents = async () => {
    const r = await api("/api/admin/events");
    if (r.ok) setEvents(r.events || []);
  };

  useEffect(() => {
    if (sub === "cancels") loadCancels();
    if (sub === "payments") loadEvents();
  }, [sub]);
  useEffect(() => {
    if (sub !== "payments") return;
    const t = setTimeout(loadPayments, 250);
    return () => clearTimeout(t);
  }, [q, status, eventId, sub]);

  const decide = async (id: number, approve: boolean) => {
    if (!confirm(approve ? "درخواست لغو تأیید شود؟ رزرو لغو و بازپرداخت ثبت می‌شود." : "درخواست لغو رد شود؟")) return;
    const r = await api(`/api/admin/cancel-requests/${id}/decide`, {
      method: "POST",
      body: { approve, refund_tracking: refundTracking[id] || "", admin_note: note[id] || "" },
    });
    if (r.ok) {
      setMsg(approve ? `لغو تأیید شد. شماره پیگیری بازپرداخت: ${r.refund_tracking} — این شماره را برای کاربر ارسال کنید.` : "درخواست لغو رد شد.");
      loadCancels();
    } else setMsg(r.error || "خطا");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-black text-lg">پرداخت‌ها و درخواست‌های لغو</h2>
        <div className="glass rounded-full p-1 flex text-[11px]">
          <button onClick={() => setSub("cancels")} className={`px-4 py-2 rounded-full font-bold ${sub === "cancels" ? "bg-white/15 text-[#ffe3a8]" : "text-white/55"}`}>درخواست‌های لغو</button>
          <button onClick={() => setSub("payments")} className={`px-4 py-2 rounded-full font-bold ${sub === "payments" ? "bg-white/15 text-[#ffe3a8]" : "text-white/55"}`}>تراکنش‌های پرداخت</button>
        </div>
      </div>
      {msg && <Alert type="success">{msg}</Alert>}

      {sub === "cancels" ? (
        loading ? <Spinner /> : (
          <div className="grid gap-4">
            {requests.length === 0 && <div className="glass rounded-3xl p-8 text-center text-sm text-white/50">درخواست لغوی ثبت نشده است.</div>}
            {requests.map((c) => (
              <div key={c.id} className="glass rounded-3xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={c.status} />
                      <span className="chip bg-[#f5c56b]/10 border-[#f5c56b]/30 text-[#ffe3a8]" dir="ltr">{c.tracking_code}</span>
                    </div>
                    <div className="font-bold text-sm mt-2">{c.event_title}</div>
                                          <div className="text-xs text-white/55 mt-1">
                      کاربر: <span dir="ltr">{c.phone}</span> · {`${c.first_name || ""} ${c.last_name || ""}`.trim()} · تاریخ درخواست: {faDateTime(c.created_at)}
                    </div>
                    <div className="flex flex-wrap gap-2 items-center mt-1">
                      <span className="text-xs text-white/55">کارت:</span>
                      <span dir="ltr" className="text-xs text-white/85 font-mono">{c.card_number || "—"}</span>
                      <button onClick={() => { navigator.clipboard.writeText(c.card_number || ""); }} className="btn-ghost !py-0.5 !px-2 !text-[10px]">کپی</button>
                      {c.sheba && (
                        <>
                          <span className="text-xs text-white/55">شبا:</span>
                          <span dir="ltr" className="text-xs text-white/85 font-mono">{c.sheba}</span>
                          <button onClick={() => { navigator.clipboard.writeText(c.sheba || ""); }} className="btn-ghost !py-0.5 !px-2 !text-[10px]">کپی</button>
                        </>
                      )}
                    </div>
                    <div className="text-xs text-white/55 mt-1">دلیل کاربر: {c.reason || "—"}</div>
                  </div>
                  <div className="text-left text-xs space-y-1">
                    <div>مبلغ کل رزرو: <span className="text-white/85">{faPrice(c.total_amount)}</span></div>
                    <div>مبلغ کسرشده: <span className="text-rose-300">{faPrice(c.fee_amount)}</span></div>
                    <div>مبلغ قابل استرداد: <span className="text-emerald-300 font-bold">{faPrice(c.refund_amount)}</span></div>
                  </div>
                </div>
                {c.status === "pending" ? (
                  <div className="grid md:grid-cols-3 gap-2 items-end pt-3 border-t border-white/10">
                    <div>
                      <label className="label">شماره پیگیری بازپرداخت (اختیاری)</label>
                      <input className="field !py-2 !text-xs" dir="ltr" placeholder="خودکار تولید می‌شود" value={refundTracking[c.id] || ""} onChange={(e) => setRefundTracking((s) => ({ ...s, [c.id]: e.target.value }))} />
                    </div>
                    <div>
                      <label className="label">توضیح مدیر (اختیاری)</label>
                      <input className="field !py-2 !text-xs" value={note[c.id] || ""} onChange={(e) => setNote((s) => ({ ...s, [c.id]: e.target.value }))} />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => decide(c.id, true)} className="btn-gold !py-2 !text-xs flex-1">تأیید و ثبت بازپرداخت</button>
                      <button onClick={() => decide(c.id, false)} className="btn-danger !py-2 !text-xs">رد درخواست</button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-white/10 text-xs text-white/60 space-y-1">
                    <div>نتیجه: <StatusBadge status={c.status} /> · تاریخ بررسی: {faDateTime(c.decided_at)}</div>
                    {c.refund_tracking && (
                      <div className="flex flex-wrap gap-2 items-center">
                        <span>شماره پیگیری بازپرداخت: <span dir="ltr" className="text-[#ffe3a8]">{c.refund_tracking}</span></span>
                        <button onClick={() => { navigator.clipboard.writeText(c.refund_tracking || ""); }} className="btn-ghost !py-0.5 !px-2 !text-[10px]">کپی</button>
                        <button onClick={() => { navigator.clipboard.writeText(`شماره پیگیری بازپرداخت شما: ${c.refund_tracking}`); }} className="btn-gold !py-0.5 !px-2 !text-[10px]">آماده ارسال</button>
                      </div>
                    )}
                    {c.admin_note && <div>توضیح مدیر: {c.admin_note}</div>}
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <input className="field flex-1 min-w-[200px]" placeholder="جست‌وجو با کد رهگیری، شناسه مرجع، موبایل..." value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="field !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">همه وضعیت‌ها</option>
              <option value="success">موفق</option>
              <option value="failed">ناموفق</option>
              <option value="pending">در انتظار</option>
            </select>
            <select className="field !w-auto min-w-[160px]" value={eventId} onChange={(e) => setEventId(e.target.value)}>
              <option value="">همه رویدادها</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.title}</option>
              ))}
            </select>
            <a href="/api/admin/export/finance" className="btn-ghost !py-2.5 !text-xs">⬇ خروجی گزارش مالی (Excel)</a>
          </div>
          {loading ? <Spinner /> : (
            <div className="glass rounded-3xl p-4 overflow-auto">
              <table className="w-full text-xs text-right min-w-[820px]">
                <thead className="text-white/45 border-b border-white/10">
                  <tr>
                    <th className="py-2.5 px-3">#</th><th className="py-2.5 px-3">کد رهگیری</th><th className="py-2.5 px-3">رویداد</th><th className="py-2.5 px-3">کاربر</th>
                    <th className="py-2.5 px-3">مبلغ</th><th className="py-2.5 px-3">وضعیت پرداخت</th><th className="py-2.5 px-3">وضعیت رزرو</th><th className="py-2.5 px-3">شناسه مرجع</th><th className="py-2.5 px-3">تاریخ</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-white/5">
                      <td className="py-2.5 px-3">{faNum(p.id)}</td>
                      <td className="py-2.5 px-3" dir="ltr">{p.tracking_code || "—"}</td>
                      <td className="py-2.5 px-3">{p.event_title}</td>
                      <td className="py-2.5 px-3" dir="ltr">{p.phone}</td>
                      <td className="py-2.5 px-3">{faPrice(p.amount)}</td>
                      <td className="py-2.5 px-3"><StatusBadge status={p.status} /></td>
                      <td className="py-2.5 px-3"><StatusBadge status={p.reservation_status} /></td>
                      <td className="py-2.5 px-3" dir="ltr">{p.ref_id || "—"}</td>
                      <td className="py-2.5 px-3">{faDateTime(p.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
