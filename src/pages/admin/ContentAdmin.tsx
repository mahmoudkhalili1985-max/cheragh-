import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { Alert, Spinner } from "../../components/ui";
import { useApp } from "../../context/AppContext";
import { F } from "./EventsAdmin";

export default function ContentAdmin() {
  const { refreshSite } = useApp();
  const [data, setData] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/admin/settings").then((r) => {
      if (r.ok) {
        const s = r.settings || {};
        setData({
          brand: { name: "", latin: "", slogan: "", message: "", ...(s.brand || {}) },
          home: { heroTitle: "", heroSubtitle: "", heroText: "", primaryCta: "", secondaryCta: "", ...(s.home || {}) },
          about: { story: "", mission: [], tourism: { title: "", text: "", points: [] }, ...(s.about || {}) },
          members: s.members || [],
          socials: s.socials || [],
          contact: { phone: "", email: "", address: "", hours: "", ...(s.contact || {}) },
          cancelPolicy: { title: "", text: "", ...(s.cancelPolicy || {}) },
        });
      }
    });
  }, []);

  if (!data) return <Spinner />;

  const set = (path: string, value: any) => {
    setData((d: any) => {
      const n = structuredClone(d);
      const keys = path.split(".");
      let cur = n;
      for (let i = 0; i < keys.length - 1; i++) cur = cur[keys[i]];
      cur[keys[keys.length - 1]] = value;
      return n;
    });
  };

  const lines = (arr: string[]) => (arr || []).join("\n");
  const toLines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);

  const save = async () => {
    setSaving(true);
    setError("");
    const r = await api("/api/admin/settings", { method: "PUT", body: data });
    setSaving(false);
    if (!r.ok) { setError(r.error || "خطا در ذخیره"); return; }
    await refreshSite();
    setMsg("محتوای سایت ذخیره شد و در سایت اعمال شد.");
    setTimeout(() => setMsg(""), 3500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-black text-lg">مدیریت محتوای سایت</h2>
        <button onClick={save} disabled={saving} className="btn-gold !py-2.5 !text-xs">{saving ? "در حال ذخیره..." : "ذخیره همه تغییرات"}</button>
      </div>
      {msg && <Alert type="success">{msg}</Alert>}
      {error && <Alert>{error}</Alert>}

      <div className="glass rounded-3xl p-6 space-y-4">
        <h3 className="font-black text-sm text-[#ffe3a8]">هویت برند و شعار</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <F label="نام گروه"><input className="field" value={data.brand.name} onChange={(e) => set("brand.name", e.target.value)} /></F>
          <F label="نام لاتین"><input className="field" dir="ltr" value={data.brand.latin} onChange={(e) => set("brand.latin", e.target.value)} /></F>
          <F label="شعار اصلی"><input className="field" value={data.brand.slogan} onChange={(e) => set("brand.slogan", e.target.value)} /></F>
          <F label="پیام اصلی برند"><input className="field" value={data.brand.message} onChange={(e) => set("brand.message", e.target.value)} /></F>
        </div>
      </div>

      <div className="glass rounded-3xl p-6 space-y-4">
        <h3 className="font-black text-sm text-[#ffe3a8]">بخش صفحه اصلی (Hero)</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <F label="عنوان اصلی"><input className="field" value={data.home.heroTitle} onChange={(e) => set("home.heroTitle", e.target.value)} /></F>
          <F label="زیرعنوان"><input className="field" value={data.home.heroSubtitle} onChange={(e) => set("home.heroSubtitle", e.target.value)} /></F>
          <F label="دکمه اصلی"><input className="field" value={data.home.primaryCta} onChange={(e) => set("home.primaryCta", e.target.value)} /></F>
          <F label="دکمه دوم"><input className="field" value={data.home.secondaryCta} onChange={(e) => set("home.secondaryCta", e.target.value)} /></F>
        </div>
        <F label="توضیح کوتاه"><textarea className="field" rows={2} value={data.home.heroText} onChange={(e) => set("home.heroText", e.target.value)} /></F>
      </div>

      <div className="glass rounded-3xl p-6 space-y-4">
        <h3 className="font-black text-sm text-[#ffe3a8]">بخش معرفی گروه</h3>
        <F label="داستان گروه (پاراگراف‌ها را با یک خط خالی جدا کنید)"><textarea className="field" rows={6} value={data.about.story} onChange={(e) => set("about.story", e.target.value)} /></F>
        <F label="مأموریت‌ها (هر خط یک مورد)"><textarea className="field" rows={6} value={lines(data.about.mission)} onChange={(e) => set("about.mission", toLines(e.target.value))} /></F>
        <div className="grid md:grid-cols-2 gap-4">
          <F label="عنوان بخش گردشگری نجومی"><input className="field" value={data.about.tourism?.title || ""} onChange={(e) => set("about.tourism.title", e.target.value)} /></F>
          <F label="متن بخش گردشگری"><textarea className="field" rows={2} value={data.about.tourism?.text || ""} onChange={(e) => set("about.tourism.text", e.target.value)} /></F>
        </div>
        <F label="موارد گردشگری نجومی (هر خط یک مورد)"><textarea className="field" rows={5} value={lines(data.about.tourism?.points || [])} onChange={(e) => set("about.tourism.points", toLines(e.target.value))} /></F>
      </div>

      <div className="glass rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-sm text-[#ffe3a8]">اعضای گروه</h3>
          <button onClick={() => set("members", [...data.members, { name: "", role: "", bio: "" }])} className="btn-dark !py-1.5 !px-4 !text-[11px]">+ افزودن عضو</button>
        </div>
        {data.members.map((m: any, i: number) => (
          <div key={i} className="grid md:grid-cols-[1fr_1fr_2fr_auto] gap-2 items-center">
            <input className="field !py-2 !text-xs" placeholder="نام" value={m.name} onChange={(e) => { const n = [...data.members]; n[i] = { ...n[i], name: e.target.value }; set("members", n); }} />
            <input className="field !py-2 !text-xs" placeholder="نقش" value={m.role} onChange={(e) => { const n = [...data.members]; n[i] = { ...n[i], role: e.target.value }; set("members", n); }} />
            <input className="field !py-2 !text-xs" placeholder="معرفی کوتاه" value={m.bio} onChange={(e) => { const n = [...data.members]; n[i] = { ...n[i], bio: e.target.value }; set("members", n); }} />
            <button onClick={() => set("members", data.members.filter((_: any, j: number) => j !== i))} className="btn-danger !py-1.5 !px-3 !text-[11px]">حذف</button>
          </div>
        ))}
      </div>

      <div className="glass rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-sm text-[#ffe3a8]">شبکه‌های اجتماعی</h3>
          <button onClick={() => set("socials", [...data.socials, { name: "", url: "" }])} className="btn-dark !py-1.5 !px-4 !text-[11px]">+ افزودن شبکه</button>
        </div>
        {data.socials.map((s: any, i: number) => (
          <div key={i} className="grid md:grid-cols-[1fr_1fr_2fr_auto] gap-2 items-center">
            <input className="field !py-2 !text-xs" placeholder="نام (مثلاً اینستاگرام)" value={s.name} onChange={(e) => { const n = [...data.socials]; n[i] = { ...n[i], name: e.target.value }; set("socials", n); }} />
            <select className="field !py-2 !text-xs" value={s.icon || "other"} onChange={(e) => { const n = [...data.socials]; n[i] = { ...n[i], icon: e.target.value }; set("socials", n); }}>
              <option value="telegram">تلگرام</option>
              <option value="bale">بله</option>
              <option value="instagram">اینستاگرام</option>
              <option value="youtube">یوتیوب</option>
              <option value="other">سایر</option>
            </select>
            <input className="field !py-2 !text-xs" dir="ltr" placeholder="https://..." value={s.url} onChange={(e) => { const n = [...data.socials]; n[i] = { ...n[i], url: e.target.value }; set("socials", n); }} />
            <button onClick={() => set("socials", data.socials.filter((_: any, j: number) => j !== i))} className="btn-danger !py-1.5 !px-3 !text-[11px]">حذف</button>
          </div>
        ))}
      </div>

      <div className="glass rounded-3xl p-6 space-y-4">
        <h3 className="font-black text-sm text-[#ffe3a8]">اطلاعات تماس</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <F label="تلفن (نمایشی)"><input className="field" value={data.contact.phone} onChange={(e) => set("contact.phone", e.target.value)} /></F>
          <F label="ایمیل"><input className="field" dir="ltr" value={data.contact.email} onChange={(e) => set("contact.email", e.target.value)} /></F>
          <F label="نشانی"><input className="field" value={data.contact.address} onChange={(e) => set("contact.address", e.target.value)} /></F>
          <F label="ساعات فعالیت"><input className="field" value={data.contact.hours} onChange={(e) => set("contact.hours", e.target.value)} /></F>
        </div>
      </div>

      <div className="glass rounded-3xl p-6 space-y-4">
        <h3 className="font-black text-sm text-[#ffe3a8]">قوانین لغو و بازپرداخت</h3>
        <F label="متن قوانین"><textarea className="field" rows={4} value={data.cancelPolicy.text} onChange={(e) => set("cancelPolicy.text", e.target.value)} /></F>
      </div>

      <div className="flex justify-end">
        <button onClick={save} disabled={saving} className="btn-gold !py-2.5 !text-xs">{saving ? "در حال ذخیره..." : "ذخیره همه تغییرات"}</button>
      </div>
    </div>
  );
}
