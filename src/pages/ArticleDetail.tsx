import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { RichText, Spinner } from "../components/ui";
import { faDate, faNum } from "../lib/format";

export default function ArticleDetail() {
  const { slug } = useParams();
  const [article, setArticle] = useState<any>(null);
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    window.scrollTo(0, 0);
    api(`/api/articles/${slug}`).then((r) => {
      if (r.ok) {
        setArticle(r.article);
        setRelated(r.related || []);
      }
      setLoading(false);
    });
  }, [slug]);

  if (loading) return <div className="pt-36"><Spinner /></div>;
  if (!article) return <div className="pt-40 text-center text-white/60">مقاله پیدا نشد. <Link to="/articles" className="text-[#f5c56b] underline">بازگشت به مقالات</Link></div>;

  const url = window.location.href;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 px-5">
      <div className="mx-auto max-w-3xl">
        <Link to="/articles" className="text-xs text-white/55 hover:text-[#f5c56b] mb-4 inline-block">→ بازگشت به مقالات</Link>
        <div className="chip border-[#f5c56b]/30 bg-[#f5c56b]/10 text-[#ffe3a8] mb-4">{article.category}</div>
        <h1 className="text-2xl md:text-4xl font-black leading-[1.6] mb-4">{article.title}</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/50 mb-6">
          <span>نویسنده: {article.author || "تیم چراغ"}</span>
          <span>{faDate(article.published_at)}</span>
          <span>{faNum(article.reading_time)} دقیقه مطالعه</span>
          <span>{faNum(article.views)} بازدید</span>
        </div>
        <div className="rounded-3xl overflow-hidden mb-8 h-56 md:h-80">
          <img src={article.cover} alt={article.title} className="w-full h-full object-cover" />
        </div>
        <div className="glass rounded-3xl p-6 md:p-9">
          <RichText text={article.content} />
        </div>

        {/* share */}
        <div className="glass rounded-3xl p-5 mt-6 flex flex-wrap items-center gap-3">
          <span className="text-sm text-white/65">اشتراک‌گذاری:</span>
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(article.title)}`}
            target="_blank"
            rel="noreferrer"
            className="chip border-white/15 text-white/75 hover:border-[#38e8d8]/60 hover:text-[#38e8d8]"
          >
            تلگرام
          </a>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(article.title + " " + url)}`}
            target="_blank"
            rel="noreferrer"
            className="chip border-white/15 text-white/75 hover:border-emerald-400/60 hover:text-emerald-300"
          >
            واتس‌اپ
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noreferrer"
            className="chip border-white/15 text-white/75 hover:border-sky-400/60 hover:text-sky-300"
          >
            ایکس
          </a>
          <button onClick={copyLink} className="chip border-white/15 text-white/75 hover:border-[#f5c56b]/60 hover:text-[#f5c56b]">
            {copied ? "لینک کپی شد ✓" : "کپی لینک"}
          </button>
        </div>
      </div>

      {related.length > 0 && (
        <div className="mx-auto max-w-6xl mt-16">
          <h2 className="text-xl font-black text-[#ffe3a8] mb-6 text-center">مطالب مرتبط</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {related.map((a) => (
              <Link key={a.id} to={`/articles/${a.slug}`} className="card card-hover group">
                <div className="h-36 overflow-hidden">
                  <img src={a.cover} alt={a.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                </div>
                <div className="p-5">
                  <div className="text-[11px] text-[#f5c56b] mb-1">{a.category}</div>
                  <div className="font-bold text-sm leading-7 group-hover:text-[#ffe3a8] transition-colors">{a.title}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
