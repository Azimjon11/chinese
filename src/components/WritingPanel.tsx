import { useEffect, useRef, useState } from "react";
import HanziWriter from "hanzi-writer";
import type { Word } from "../lib/dictionary";
import { record } from "../lib/stats";
import { t } from "../lib/strings";

const loadChar = (char: string) =>
  fetch(`/hanzi/${char.codePointAt(0)!.toString(16)}.json`).then((r) => {
    if (!r.ok) throw new Error("no stroke data");
    return r.json();
  });

/** Stroke-order animation and writing practice for each character of a word. */
export default function WritingPanel({ word, onClose }: { word: Word; onClose: () => void }) {
  const chars = [...word.hanzi].filter((c) => /\p{Script=Han}/u.test(c));
  const [index, setIndex] = useState(0);
  const [message, setMessage] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);

  useEffect(() => {
    const el = box.current!;
    el.innerHTML = "";
    setMessage("");
    let live = true;
    const w = HanziWriter.create(el, chars[index], {
      width: 260, height: 260, padding: 12,
      strokeColor: "#047857", drawingColor: "#1c1917", drawingWidth: 24,
      delayBetweenStrokes: 250,
      charDataLoader: loadChar,
      onLoadCharDataSuccess: () => { if (live) setTimeout(() => live && w.animateCharacter(), 0); },
      onLoadCharDataError: () => { if (live) setMessage(t.noStrokes); },
    });
    writer.current = w;
    return () => { live = false; w.cancelQuiz(); w.pauseAnimation(); };
  }, [word.hanzi, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const animate = () => { setMessage(""); writer.current?.cancelQuiz(); writer.current?.animateCharacter(); };
  const practise = () => {
    setMessage(t.drawHint);
    writer.current?.quiz({
      showHintAfterMisses: 2,
      onComplete: ({ totalMistakes }) => {
        record("written");
        setMessage(`${t.wellDone} ${t.mistakes}: ${totalMistakes}`);
      },
    });
  };

  return (
    <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t.writing} onClick={(e) => e.stopPropagation()}
        className="max-h-dvh w-full max-w-sm overflow-auto rounded-t-3xl bg-white p-5 text-center sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <span className="text-emerald-700">{word.pinyin}</span>
          <button className="btn-soft" onClick={onClose}>{t.close}</button>
        </div>
        {chars.length > 1 && (
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {chars.map((c, i) => (
              <button key={i} lang="zh-CN" onClick={() => setIndex(i)}
                className={`rounded-xl border-2 px-3 py-1 text-xl ${i === index ? "border-emerald-700" : "border-stone-200"}`}>{c}</button>
            ))}
          </div>
        )}
        <div ref={box} className="mx-auto my-4 h-[260px] w-[260px] touch-none rounded-2xl border border-stone-200" />
        <p className="min-h-6 text-sm text-stone-600">{message}</p>
        <div className="mt-3 flex justify-center gap-2">
          <button className="btn-soft" onClick={animate}>{t.showStrokes}</button>
          <button className="btn" onClick={practise}>{t.practise}</button>
        </div>
      </div>
    </div>
  );
}
