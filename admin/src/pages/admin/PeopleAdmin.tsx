import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { Spinner, StatusBadge } from "../../components/ui";
import { faDateTime, faNum, faPrice } from "../../lib/format";

export default function PeopleAdmin() {
  const [sub, setSub] = useState<"users" | "reservations">("users");
  const [users, setUsers] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [userRes, setUserRes] = useState<any[]>([]);

  const loadUsers = async (query = "") => {
    setLoading(true);
    const r = await api(`/api/admin/users?q=${encodeURIComponent(query)}`);
    if (r.ok) setUsers(r.users || []);
    setLoading(false);
  };
  const loadReservations = async (query = "") => {
    setLoading(true);
    const r = await api(`/api/admin/reservations?q=${encodeURIComponent(query)}`);
    if (r.ok) setReservations(r.reservations || []);
    setLoading(false);
  };

  useEffect(() => {
    const t = setTimeout(() => (sub === "users" ? loadUsers(q) : loadReservations(q)), 250);
    return () => clearTimeout(t);
  }, [q, sub]);

  const showUserReservations = async (u: any) => {
    if (expanded === u.id) { setExpanded(null); return; }
    setExpanded(u.id);
    const r = await api(`/api/admin/users/${u.id}/reservations`);
    if (r.ok) setUserRes(r.reservations || []);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-black text-lg">کاربران و رزروها</h2>
        <div className="glass rounded-full p-1 flex text-[11px]">
          <button onClick={() => setSub("users")} className={`px-4 py-2 rounded-full font-bold ${sub === "users" ? "bg-white/15 text-[#ffe3a8]" : "text-white/55"}`}>کاربران</button>
          <button onClick={() => setSub("reservations")} className={`px-4 py-2 rounded-full font-bold ${sub === "reservations" ? "bg-white/15 text-[#ffe3a8]" : "text-white/55"}`}>همه رزروها</button>
        </div>
      </div>
      <input className="field" placeholder={sub === "users" ? "جست‌وجو با شماره موبایل یا نام..." : "جست‌وجو با کد رهگیری، موبایل یا رویداد..."} value={q} onChange={(e) => setQ(e.target.value)} />

      {loading ? (
        <Spinner />
      ) : sub === "users" ? (
        <div className="grid gap-3">
          {users.length === 0 && <div className="glass rounded-3xl p-8 text-center text-sm text-white/50">کاربری پیدا نشد.</div>}
          {users.map((u) => (
            <div key={u.id} className="glass rounded-3xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">{`${u.first_name || ""} ${u.last_name || ""}`.trim() || "بدون نام"}</span>
                    {u.is_admin && <span className="chip bg-[#f5c56b]/15 text-[#ffe3a8] border-[#f5c56b]/30">مدیر</span>}
                  </div>
                  <div className="text-xs text-white/55 mt-1" dir="ltr">{u.phone} · عضو از {faDateTime(u.created_at)}</div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-xs text-white/55 text-left">
                    <div>{faNum(u.reservations_count)} رزرو</div>
                    <div className="text-[#38e8d8] mt-0.5">{faPrice(u.paid_total)}</div>
                  </div>
                  <button onClick={() => showUserReservations(u)} className="btn-dark !py-1.5 !px-4 !text-[11px]">{expanded === u.id ? "بستن" : "سوابق رزرو"}</button>
                </div>
              </div>
              {expanded === u.id && (
                <div className="mt-4 pt-4 border-t border-white/10 space-y-2">
                  {userRes.length === 0 && <div className="text-xs text-white/45">رزروی ندارد.</div>}
                  {userRes.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white/[0.03] rounded-xl px-3 py-2.5">
                      <span>{r.event?.title}</span>
                      <span className="flex items-center gap-2 flex-wrap">
                        <StatusBadge status={r.status} />
                        <StatusBadge status={r.payment_status} />
                        {r.tracking_code && <span dir="ltr">{r.tracking_code}</span>}
                        <span>{faPrice(r.total_amount)}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="glass rounded-3xl p-4 overflow-auto">
          <table className="w-full text-xs text-right min-w-[760px]">
            <thead className="text-white/45 border-b border-white/10">
              <tr>
                <th className="py-2.5 px-3">کد رهگیری</th><th className="py-2.5 px-3">رویداد</th><th className="py-2.5 px-3">کاربر</th>
                <th className="py-2.5 px-3">نفرات</th><th className="py-2.5 px-3">مبلغ</th><th className="py-2.5 px-3">رزرو</th><th className="py-2.5 px-3">پرداخت</th><th className="py-2.5 px-3">تاریخ</th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((r) => (
                <tr key={r.id} className="border-b border-white/5">
                  <td className="py-2.5 px-3" dir="ltr">{r.tracking_code || "—"}</td>
                  <td className="py-2.5 px-3">{r.event_title}</td>
                  <td className="py-2.5 px-3" dir="ltr">{r.phone}</td>
                  <td className="py-2.5 px-3">{faNum(r.quantity)}</td>
                  <td className="py-2.5 px-3">{faPrice(r.total_amount)}</td>
                  <td className="py-2.5 px-3"><StatusBadge status={r.status} /></td>
                  <td className="py-2.5 px-3"><StatusBadge status={r.payment_status === "cancelled" ? "cancelled" : r.payment_status} /></td>
                  <td className="py-2.5 px-3">{faDateTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
