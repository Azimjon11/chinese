import { useState } from "react";
import { Link } from "react-router-dom";
import { useCards } from "../lib/cards";
import { STARTER_WORDS, wordKey, type Word } from "../lib/dictionary";
import { buildQuiz, type Question } from "../lib/quiz";
import { record } from "../lib/stats";
import { t } from "../lib/strings";

export default function Quiz() {
  const cards = useCards();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [missed, setMissed] = useState<Word[]>([]);

  const start = () => { setQuestions(buildQuiz(cards, STARTER_WORDS)); setI(0); setPicked(null); setMissed([]); };

  if (cards.length === 0)
    return (
      <div className="panel text-center">
        <p className="mb-4">{t.noCards}</p>
        <Link to="/" className="btn">{t.findWords}</Link>
      </div>
    );

  if (questions.length === 0)
    return <div className="panel text-center"><button className="btn" onClick={start}>{t.start} ({cards.length})</button></div>;

  const q = questions[i];
  if (!q)
    return (
      <div className="panel text-center">
        <p className="text-stone-500">{t.score}</p>
        <p className="my-2 text-4xl font-semibold">{questions.length - missed.length} / {questions.length}</p>
        {missed.length > 0 && (
          <div className="my-4">
            <p className="mb-2 text-sm text-stone-500">{t.missed}</p>
            {missed.map((w) => <p key={wordKey(w)}><span lang="zh-CN">{w.hanzi}</span> · {w.pinyin} · {w.english}</p>)}
          </div>
        )}
        <button className="btn" onClick={start}>{t.restart}</button>
      </div>
    );

  const choose = (o: string) => {
    if (picked) return;
    setPicked(o);
    record(o === q.word.english ? "correct" : "wrong");
    if (o !== q.word.english) setMissed((m) => [...m, q.word]);
  };

  return (
    <div className="panel">
      <p className="text-sm text-stone-500">{i + 1} / {questions.length}</p>
      <p className="my-8 text-center text-7xl" lang="zh-CN">{q.word.hanzi}</p>
      <div className="grid gap-2">
        {q.options.map((o) => {
          const style = !picked ? "border-stone-300"
            : o === q.word.english ? "border-emerald-700 bg-emerald-50"
            : o === picked ? "border-red-500 bg-red-50" : "border-stone-200 opacity-60";
          return <button key={o} onClick={() => choose(o)} className={`rounded-xl border-2 px-4 py-3 text-left ${style}`}>{o}</button>;
        })}
      </div>
      {picked && (
        <div className="mt-4 flex items-center justify-between">
          <span className="text-emerald-700">{q.word.pinyin}</span>
          <button className="btn" onClick={() => { setI(i + 1); setPicked(null); }}>{t.next}</button>
        </div>
      )}
    </div>
  );
}
