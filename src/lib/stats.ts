import { useSyncExternalStore } from "react";

export type Activity = "review" | "correct" | "wrong" | "written";
export type Day = Record<Activity, number>;
/** Activity per local calendar day, keyed YYYY-MM-DD. */
export type History = Record<string, Day>;

const KEY = "chinese.stats.v1";

export function dayKey(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function daysAgo(n: number, from = new Date()) {
  const d = new Date(from);
  d.setHours(12, 0, 0, 0); // noon avoids daylight-saving surprises
  d.setDate(d.getDate() - n);
  return d;
}

/** Days in a row with any activity. Today not practised yet does not break the streak. */
export function currentStreak(h: History, now = new Date()) {
  let n = h[dayKey(now)] ? 0 : 1;
  let streak = 0;
  while (h[dayKey(daysAgo(n, now))]) { streak++; n++; }
  return streak;
}

export function longestStreak(h: History) {
  let best = 0;
  for (const key of Object.keys(h)) {
    const start = new Date(`${key}T12:00:00`);
    if (h[dayKey(daysAgo(1, start))]) continue; // not the first day of a run
    let len = 1;
    while (h[dayKey(daysAgo(-len, start))]) len++;
    best = Math.max(best, len);
  }
  return best;
}

export const dayTotal = (d?: Day) => (d ? d.review + d.correct + d.wrong + d.written : 0);

function load(): History {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

let history = load();
const listeners = new Set<() => void>();

export function record(activity: Activity) {
  const key = dayKey();
  const day: Day = { ...(history[key] ?? { review: 0, correct: 0, wrong: 0, written: 0 }) };
  day[activity]++;
  history = { ...history, [key]: day };
  try { localStorage.setItem(KEY, JSON.stringify(history)); } catch { /* storage blocked: keep in memory */ }
  listeners.forEach((f) => f());
}

export function useHistory() {
  return useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), () => history);
}
