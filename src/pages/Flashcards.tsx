import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { gradeCard, toggleCard, useCards, type Grade } from "../lib/cards";
import { wordKey, type Word } from "../lib/dictionary";
import { canSpeak, speak } from "../lib/speak";
import { record } from "../lib/stats";
import { t } from "../lib/strings";
const WritingPanel = lazy(() => import("../components/WritingPanel"));

const GRADES: Grade[] = ["again", "hard", "good", "easy"];

export default function Flashcards() {
  const cards = useCards();
  const [flipped, setFlipped] = useState(false);
  const [writing, setWriting] = useState<Word | null>(null);
  const [extra, setExtra] = useState<string[]>([]); // "practise all" queue

  if (cards.length === 0)
    return (
      <div className="panel text-center">
        <p className="mb-4">{t.noCards}</p>
        <Link to="/" className="btn">{t.findWords}</Link>
      </div>
    );

  const card = extra.length
    ? cards.find((c) => wordKey(c) === extra[0])
    : cards.filter((c) => c.due <= Date.now()).sort((a, b) => a.due - b.due)[0];

  const grade = (g: Grade) => {
    if (!card) return;
    gradeCard(wordKey(card), g);
    record("review");
    setExtra((x) => x.slice(1));
    setFlipped(false);
  };

  return (
    <>
      {card ? (
        <>
          <button onClick={() => setFlipped(!flipped)} className="panel flex min-h-64 w-full flex-col items-center justify-center gap-3">
            <span className="text-7xl" lang="zh-CN">{card.hanzi}</span>
            {flipped ? (
              <>
                <span className="text-2xl text-emerald-700">{card.pinyin}</span>
                <span className="text-lg">{card.english}</span>
              </>
            ) : <span className="text-sm text-stone-400">{t.show}</span>}
          </button>
          <div className="mt-3 flex justify-center gap-2">
            {canSpeak && <button className="btn-soft" onClick={() => speak(card.hanzi)}>🔊 {t.listen}</button>}
            <button className="btn-soft" onClick={() => setWriting(card)}>✍️ {t.write}</button>
          </div>
          {flipped && (
            <div className="mt-3 grid grid-cols-4 gap-2">
              {GRADES.map((g) => <button key={g} className="btn-soft" onClick={() => grade(g)}>{t[g]}</button>)}
            </div>
          )}
        </>
      ) : (
        <div className="panel text-center">
          <p className="mb-4">{t.done}</p>
          <button className="btn" onClick={() => setExtra(cards.map(wordKey))}>{t.practiseAll}</button>
        </div>
      )}
      {writing && <Suspense fallback={null}><WritingPanel word={writing} onClose={() => setWriting(null)} /></Suspense>}
      <h2 className="mt-8 mb-2 px-2 text-sm font-medium text-stone-500">{t.myWords}</h2>
      <ul className="panel divide-y divide-stone-100">
        {cards.map((c) => (
          <li key={wordKey(c)} className="flex items-center justify-between gap-3 py-2">
            <span><span lang="zh-CN" className="text-lg">{c.hanzi}</span> <span className="text-sm text-stone-500">{c.english}</span></span>
            <button className="text-sm text-stone-400" onClick={() => { toggleCard(c); setExtra((x) => x.filter((h) => h !== wordKey(c))); }}>{t.remove}</button>
          </li>
        ))}
      </ul>
    </>
  );
}
