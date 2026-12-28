import { useState } from "react";
import { searchDictionary } from "../lib/dictionary";
import { toggleCard, useCards } from "../lib/cards";
import { canSpeak, speak } from "../lib/speak";
import { t } from "../lib/strings";

export default function Dictionary() {
  const [q, setQ] = useState("");
  const saved = new Set(useCards().map((c) => c.hanzi));
  const results = searchDictionary(q);
  return (
    <>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search}
        className="w-full rounded-full border border-stone-300 bg-white px-5 py-3 outline-emerald-700" />
      <p className="mt-2 px-2 text-xs text-stone-500">{t.sample}</p>
      {results.length === 0 && <p className="mt-6 text-center text-stone-500">{t.noResults}</p>}
      <ul className="mt-4 space-y-2">
        {results.map((w) => (
          <li key={w.hanzi} className="panel flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <span className="text-2xl" lang="zh-CN">{w.hanzi}</span>
              <span className="ml-2 text-emerald-700">{w.pinyin}</span>
              <div className="text-sm text-stone-600">{w.english}</div>
            </div>
            {canSpeak && <button className="btn-soft" onClick={() => speak(w.hanzi)} aria-label={`${t.listen}: ${w.hanzi}`}>🔊</button>}
            <button className={saved.has(w.hanzi) ? "btn-soft" : "btn"} onClick={() => toggleCard(w)}>
              {saved.has(w.hanzi) ? t.added : t.add}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
