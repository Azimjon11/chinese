import { useSyncExternalStore } from "react";
import { wordKey, type Word } from "./dictionary";

export interface Card extends Word { due: number; interval: number; ease: number }
export type Grade = "again" | "hard" | "good" | "easy";

const KEY = "chinese.cards.v1";
const DAY = 86_400_000;

function load(): Card[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

let cards = load();
const listeners = new Set<() => void>();

function save(next: Card[]) {
  cards = next;
  try { localStorage.setItem(KEY, JSON.stringify(cards)); } catch { /* storage blocked: keep in memory */ }
  listeners.forEach((f) => f());
}

export function useCards() {
  return useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), () => cards);
}

export function toggleCard(w: Word) {
  save(cards.some((c) => wordKey(c) === wordKey(w))
    ? cards.filter((c) => wordKey(c) !== wordKey(w))
    : [...cards, { ...w, due: Date.now(), interval: 0, ease: 2.5 }]);
}

/** Simple spaced repetition: harder answers come back sooner. */
export function gradeCard(key: string, g: Grade) {
  save(cards.map((c) => {
    if (wordKey(c) !== key) return c;
    if (g === "again") return { ...c, interval: 0, ease: Math.max(1.3, c.ease - 0.2), due: Date.now() + 5 * 60_000 };
    const ease = Math.max(1.3, c.ease + (g === "easy" ? 0.15 : g === "hard" ? -0.15 : 0));
    const interval = c.interval === 0
      ? (g === "easy" ? 4 : 1)
      : Math.round(c.interval * (g === "hard" ? 1.2 : g === "easy" ? ease * 1.3 : ease));
    return { ...c, ease, interval, due: Date.now() + interval * DAY };
  }));
}
