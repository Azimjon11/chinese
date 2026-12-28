import type { Word } from "./dictionary";

export interface Question { word: Word; options: string[] }

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** One question per selected word. Wrong answers come from the selected words first,
 *  then from the dictionary when there are fewer than four. */
export function buildQuiz(selected: Word[], dictionary: Word[]): Question[] {
  return shuffle(selected).map((word) => {
    const others = (list: Word[]) => shuffle(list.map((w) => w.english).filter((e) => e !== word.english));
    const wrong = [...new Set([...others(selected), ...others(dictionary)])].slice(0, 3);
    return { word, options: shuffle([word.english, ...wrong]) };
  });
}
