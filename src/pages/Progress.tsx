import { useCards } from "../lib/cards";
import { currentStreak, dayKey, daysAgo, dayTotal, longestStreak, useHistory } from "../lib/stats";
import { t } from "../lib/strings";

export default function Progress() {
  const history = useHistory();
  const cards = useCards();
  const days = Object.values(history);
  const sum = (k: "review" | "correct" | "wrong" | "written") => days.reduce((n, d) => n + d[k], 0);
  const answered = sum("correct") + sum("wrong");
  const week = [6, 5, 4, 3, 2, 1, 0].map((n) => {
    const date = daysAgo(n);
    return { key: dayKey(date), label: date.toLocaleDateString("en", { weekday: "short" }), total: dayTotal(history[dayKey(date)]) };
  });
  const max = Math.max(1, ...week.map((d) => d.total));

  const tiles = [
    [t.savedWords, cards.length],
    [t.knownWords, cards.filter((c) => c.interval >= 7).length],
    [t.reviews, sum("review")],
    [t.accuracy, answered ? `${Math.round((sum("correct") / answered) * 100)}%` : "–"],
    [t.written, sum("written")],
    [t.longest, longestStreak(history)],
  ];

  return (
    <>
      <div className="panel text-center">
        <p className="text-5xl font-semibold">🔥 {currentStreak(history)}</p>
        <p className="mt-1 text-stone-500">{t.streak}</p>
        <p className="mt-2 text-sm text-stone-500">{history[dayKey()] ? t.doneToday : t.notToday}</p>
      </div>
      <div className="panel mt-3">
        <h2 className="mb-3 text-sm font-medium text-stone-500">{t.week}</h2>
        <div className="flex h-36 items-end gap-2">
          {week.map((d) => (
            <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-xs text-stone-500">
              <span>{d.total || ""}</span>
              <div className={`w-full rounded-t ${d.total ? "bg-emerald-700" : "bg-stone-200"}`}
                style={{ height: d.total ? `${Math.max(6, (d.total / max) * 70)}%` : 4 }} />
              <span>{d.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {tiles.map(([label, value]) => (
          <div key={label} className="panel">
            <p className="text-2xl font-semibold">{value}</p>
            <p className="text-sm text-stone-500">{label}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-stone-400">{t.onDevice}</p>
    </>
  );
}
