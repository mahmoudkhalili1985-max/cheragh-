import { useEffect, useState } from "react";
import { api, uploadImage } from "../../lib/api";
import { Alert, StatusBadge } from "../../components/ui";
import { faDateShort, faNum } from "../../lib/format";
import { F } from "./EventsAdmin";

const emptyForm = {
  id: 0,
  slug: "",
  title: "",
  excerpt: "",
  content: "",
  cover: "/covers/cover-nebula.svg",
  category: "نجوم",
  author: "",
  reading_time: 5,
  status: "published",
  published_at: "",
};

export default function ArticlesAdmin() {
  const [articles, setArticles] = useState<any[]>([]);
  const [form, setForm] = useState<any>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [cats, setCats] = useState<string[]>([]);

  const load = () =>
    api("/api/admin/articles").then((r) => {
      if (r.ok) {
        setArticles(r.articles || []);
        setCats(Array.from(new Set((r.articles || []).map((a: any) => a.category))).filter(Boolean) as string[]);
      }
    });
  useEffect(() => { load(); }, []);

  const openNew = () => {
    setError("");
    setForm({ ...emptyForm, published_at: new Date().toISOString().slice(0, 10) });
  };
  const openEdit = (a: any) => {
    setError("");
    setForm({ ...emptyForm, ...a, published_at: (a.published_at || "").slice(0, 10) });
  };
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const save = async () => {
    setError("");
    if (!form.title.trim()) { setError("عنوان مقاله را وارد کنید."); return; }
    if (!form.content.trim()) { setError("متن مقاله را وارد کنید."); return; }
    setSaving(true);
    const payload = { ...form, published_at: form.published_at ? new Date(form.published_at + "T12:00:00").toISOString() : undefined };
    const r = form.id
      ? await api(`/api/admin/articles/${form.id}`, { method: "PUT", body: payload })
      : await api("/api/admin/articles", { method: "POST", body: payload });
    setSaving(false);
    if (!r.ok) { setError(r.error || "خطا در ذخیره"); return; }
    setMsg(form.id ? "مقاله ویرایش شد." : "مقاله جدید ایجاد شد.");
    setForm(null);
    load();
    setTimeout(() => setMsg(""), 3000);
  };

  const remove = async (a: any) => {
    if (!confirm(`مقاله «${a.title}» حذف شود؟`)) return;
    const r = await api(`/api/admin/articles/${a.id}`, { method: "DELETE" });
    if (!r.ok) { alert(r.error); return; }
    load();
  };

  const uploadCover = async (file: File | null) => {
    if (!file) return;
    const r = await uploadImage(file);
    if (r.ok && r.url) set("cover", r.url);
    else alert(r.error || "خطا در بارگذاری");
  };

  if (form) {
    return (
      <div className="glass rounded-3xl p-6 md:p-7">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-black text-lg">{form.id ? "ویرایش مقاله" : "افزودن مقاله جدید"}</h2>
          <button onClick={() => setForm(null)} className="btn-dark !py-2 !px-4 !text-xs">بازگشت</button>
        </div>
        {error && <div className="mb-4"><Alert>{error}</Alert></div>}
        <div className="grid md:grid-cols-2 gap-4">
          <F label="عنوان مقاله *"><input className="field" value={form.title} onChange={(e) => set("title", e.target.value)} /></F>
          <F label="شناسه یکتا (slug) — لاتین"><input className="field" dir="ltr" value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="مثلاً galaxies-guide" /></F>
          <F label="دسته‌بندی">
            <input className="field" list="cats" value={form.category} onChange={(e) => set("category", e.target.value)} />
            <datalist id="cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
          </F>
          <F label="نویسنده"><input className="field" value={form.author} onChange={(e) => set("author", e.target.value)} /></F>
          <F label="زمان مطالعه (دقیقه)"><input type="number" className="field" value={form.reading_time} onChange={(e) => set("reading_time", e.target.value)} /></F>
          <F label="وضعیت انتشار">
            <select className="field" value={form.status} onChange={(e) => set("status", e.target.value)}>
              <option value="published">منتشر شده</option>
              <option value="draft">پیش‌نویس</option>
            </select>
          </F>
          <F label="تاریخ انتشار"><input type="date" className="field" value={form.published_at} onChange={(e) => set("published_at", e.target.value)} /></F>
          <F label="تصویر شاخص (آدرس یا بارگذاری)">
            <div className="flex gap-2">
              <input className="field" dir="ltr" value={form.cover} onChange={(e) => set("cover", e.target.value)} />
              <label className="btn-dark !py-2 !px-4 !text-xs cursor-pointer shrink-0">
                بارگذاری
                <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadCover(e.target.files?.[0] || null)} />
              </label>
            </div>
          </F>
        </div>
        {form.cover && <img src={form.cover} alt="" className="mt-3 h-28 rounded-xl object-cover" />}
        <div className="grid gap-4 mt-4">
          <F label="خلاصه مقاله"><textarea className="field" rows={2} value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} /></F>
          <F label="متن مقاله — برای تیتر از ## استفاده کنید و بین پاراگراف‌ها یک خط خالی بگذارید"><textarea className="field !leading-8" rows={14} value={form.content} onChange={(e) => set("content", e.target.value)} /></F>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={save} disabled={saving} className="btn-gold">{saving ? "در حال ذخیره..." : "ذخیره مقاله"}</button>
          <button onClick={() => setForm(null)} className="btn-ghost">انصراف</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-black text-lg">مدیریت مقالات</h2>
        <button onClick={openNew} className="btn-gold !py-2.5 !text-xs">+ افزودن مقاله جدید</button>
      </div>
      {msg && <Alert type="success">{msg}</Alert>}
      <div className="grid gap-4">
        {articles.map((a) => (
          <div key={a.id} className="glass rounded-3xl p-4 flex flex-col md:flex-row gap-4">
            <img src={a.cover} alt="" className="w-full md:w-36 h-24 rounded-2xl object-cover shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <StatusBadge status={a.status} />
                <span className="chip bg-white/10 text-white/70 border-white/20">{a.category}</span>
              </div>
              <div className="font-bold text-sm md:text-base">{a.title}</div>
              <div className="text-xs text-white/55 mt-1">{a.author || "بدون نویسنده"} · {faDateShort(a.published_at)} · {faNum(a.reading_time)} دقیقه مطالعه · {faNum(a.views)} بازدید</div>
              <div className="flex flex-wrap gap-2 mt-3">
                <button onClick={() => openEdit(a)} className="btn-ghost !py-1.5 !px-4 !text-[11px]">ویرایش</button>
                <button onClick={() => remove(a)} className="btn-danger !py-1.5 !px-4 !text-[11px]">حذف</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
