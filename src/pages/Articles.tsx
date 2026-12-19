import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Spinner } from "../components/ui";
import { faDateShort, faNum } from "../lib/format";

export default function Articles() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [articles, setArticles] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (category) params.set("category", category);
      api(`/api/articles?${params.toString()}`).then((r) => {
        if (r.ok) {
          setArticles(r.articles || []);
          if (!q && !category) setCategories(r.categories || []);
        }
        setLoading(false);
      });
    }, 250);
    return () => clearTimeout(t);
  }, [q, category]);

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="text-center mb-10">
          <div className="chip border-[#9f8cff]/40 bg-[#6d3bd4]/20 text-[#d6c8ff] mb-4">دانش و مقالات علمی</div>
          <h1 className="section-title gradient-text">کتابخانه علمی چراغ</h1>
          <p className="text-white/60 text-sm md:text-base mt-3 max-w-2xl mx-auto leading-8">
            از ستاره‌ها و سیاه‌چاله‌ها تا پیوند کیهان با زندگی، هنر و فلسفه انسان.
          </p>
        </div>

        <div className="glass rounded-3xl p-4 md:p-5 mb-8">
          <div className="relative">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="field !pr-11"
              placeholder="جست‌وجو در عنوان، متن یا نویسنده مقاله..."
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40">⌕</span>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <button onClick={() => setCategory("")} className={`chip transition ${category === "" ? "bg-[#f5c56b] text-[#1a1204] border-[#f5c56b]" : "border-white/15 text-white/65 hover:border-white/40"}`}>
              همه موضوعات
            </button>
            {categories.map((c) => (
              <button
                key={c.category}
                onClick={() => setCategory(c.category)}
                className={`chip transition ${category === c.category ? "bg-[#f5c56b] text-[#1a1204] border-[#f5c56b]" : "border-white/15 text-white/65 hover:border-white/40"}`}
              >
                {c.category} <span className="opacity-60 mr-1">({faNum(c.c)})</span>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <Spinner />
        ) : articles.length === 0 ? (
          <div className="glass rounded-3xl p-12 text-center text-white/60">مقاله‌ای با این مشخصات پیدا نشد.</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((a) => (
              <Link key={a.id} to={`/articles/${a.slug}`} className="card card-hover group flex flex-col">
                <div className="relative h-44 overflow-hidden">
                  <img src={a.cover} alt={a.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070d1f] via-transparent to-transparent" />
                  <span className="absolute top-3 right-3 chip bg-black/55 border-white/20 text-white/90 backdrop-blur">{a.category}</span>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <h3 className="font-black text-lg leading-8 group-hover:text-[#ffe3a8] transition-colors">{a.title}</h3>
                  <p className="text-xs leading-6 text-white/55 mt-2 line-clamp-3 flex-1">{a.excerpt}</p>
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/10 text-[11px] text-white/45">
                    <span>{a.author || "تیم چراغ"}</span>
                    <span>{faNum(a.reading_time)} دقیقه مطالعه · {faNum(a.views)} بازدید</span>
                  </div>
                  <div className="text-[11px] text-[#f5c56b] mt-1">{faDateShort(a.published_at)}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
