import { lazy, Suspense, useEffect, useState } from "react";
import { searchDictionary, STARTER_WORDS, wordKey, type Word } from "../lib/dictionary";
import { toggleCard, useCards } from "../lib/cards";
import { canSpeak, speak } from "../lib/speak";
import { t } from "../lib/strings";
const WritingPanel = lazy(() => import("../components/WritingPanel"));

export default function Dictionary() {
  const [q, setQ] = useState("");
  const [writing, setWriting] = useState<Word | null>(null);
  const saved = new Set(useCards().map(wordKey));
  const [results, setResults] = useState<Word[]>(STARTER_WORDS);
  const [status, setStatus] = useState<"ready" | "loading" | "error">("ready");

  useEffect(() => {
    const query = q.trim();
    if (!query) { setResults(STARTER_WORDS); setStatus("ready"); return; }
    setStatus("loading");
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchDictionary(query, controller.signal)
        .then((r) => { setResults(r); setStatus("ready"); })
        .catch(() => { if (!controller.signal.aborted) { setResults([]); setStatus("error"); } });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q]);
  return (
    <>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search}
        className="w-full rounded-full border border-stone-300 bg-white px-5 py-3 outline-emerald-700" />
            {status !== "ready" && <p className="mt-4 text-center text-stone-500">{status === "loading" ? t.searching : t.offline}</p>}
      {status === "ready" && results.length === 0 && <p className="mt-6 text-center text-stone-500">{t.noResults}</p>}
      <ul className="mt-4 space-y-2">
        {results.map((w) => (
          <li key={wordKey(w)} className="panel flex items-center gap-3">
            <button className="min-w-0 flex-1 text-left" onClick={() => setWriting(w)} aria-label={`${t.writing}: ${w.hanzi}`}>
              <span className="text-2xl" lang="zh-CN">{w.hanzi}</span>
              <span className="ml-2 text-emerald-700">{w.pinyin}</span>
              <span className="block text-sm text-stone-600">{w.english}</span>
              <span className="text-xs text-emerald-700">✍️ {t.write}</span>
            </button>
            {canSpeak && <button className="btn-soft" onClick={() => speak(w.hanzi)} aria-label={`${t.listen}: ${w.hanzi}`}>🔊</button>}
            <button className={saved.has(wordKey(w)) ? "btn-soft" : "btn"} onClick={() => toggleCard(w)}>
              {saved.has(wordKey(w)) ? t.added : t.add}
            </button>
          </li>
        ))}
      </ul>
      {writing && <Suspense fallback={null}><WritingPanel word={writing} onClose={() => setWriting(null)} /></Suspense>}
      <p className="mt-6 text-center text-xs text-stone-400">{t.credit}</p>
    </>
  );
}
