import words from "../data/sample-words.json";

export interface Word { hanzi: string; pinyin: string; english: string }

export const ALL_WORDS: Word[] = words;

const plain = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s']/g, "").toLowerCase();

/** Search by characters, pinyin (with or without tones) or English.
 *  Later this function will query Supabase; the screens will not change. */
export function searchDictionary(query: string): Word[] {
  const q = query.trim().toLowerCase();
  if (!q) return ALL_WORDS;
  const p = plain(q);
  const rank = (w: Word) => {
    if (w.hanzi === q || plain(w.pinyin) === p || w.english.toLowerCase().split("; ").includes(q)) return 0;
    if (w.hanzi.includes(q) || plain(w.pinyin).startsWith(p)) return 1;
    if (w.english.toLowerCase().split(/[^a-z]+/).some((x) => x.startsWith(q))) return 2;
    return -1;
  };
  return ALL_WORDS.map((w) => [rank(w), w] as const)
    .filter(([r]) => r >= 0)
    .sort((a, b) => a[0] - b[0])
    .map(([, w]) => w);
}
