import { useEffect, useState } from "react";
import { searchDictionary, STARTER_WORDS, wordKey, type Word } from "../lib/dictionary";
import { toggleCard, useCards } from "../lib/cards";
import { canSpeak, speak } from "../lib/speak";
import { t } from "../lib/strings";

export default function Dictionary() {
  const [q, setQ] = useState("");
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
            <div className="min-w-0 flex-1">
              <span className="text-2xl" lang="zh-CN">{w.hanzi}</span>
              <span className="ml-2 text-emerald-700">{w.pinyin}</span>
              <div className="text-sm text-stone-600">{w.english}</div>
            </div>
            {canSpeak && <button className="btn-soft" onClick={() => speak(w.hanzi)} aria-label={`${t.listen}: ${w.hanzi}`}>🔊</button>}
            <button className={saved.has(wordKey(w)) ? "btn-soft" : "btn"} onClick={() => toggleCard(w)}>
              {saved.has(wordKey(w)) ? t.added : t.add}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center text-xs text-stone-400">{t.credit}</p>
    </>
  );
}
