import words from "../data/sample-words.json";

export interface Word { hanzi: string; pinyin: string; english: string }

/** Starter words shown before a search, and used as extra quiz answers. */
export const STARTER_WORDS: Word[] = words;

/** A word can have several readings, so pinyin is part of its identity. */
export const wordKey = (w: Word) => `${w.hanzi}|${w.pinyin}`;

// The publishable key is meant to be public. Row level security protects the data.
const URL = "https://grvbrjxcbadsbzcplonb.supabase.co";
const KEY = "sb_publishable__YDBMyf4Ayu4eA3kHm7-aQ_482Tho78";

export async function searchDictionary(query: string, signal?: AbortSignal): Promise<Word[]> {
  const res = await fetch(`${URL}/rest/v1/rpc/search_dictionary`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ q: query }),
    signal,
  });
  if (!res.ok) throw new Error(`Search failed (${res.status})`);
  return mergeDuplicates(await res.json());
}

/** The dictionary can list one word twice (e.g. two traditional forms: 游 and 遊).
 *  Show it once, with all meanings, so every key on screen is unique. */
export function mergeDuplicates(words: Word[]): Word[] {
  const byKey = new Map<string, Word>();
  for (const w of words) {
    const old = byKey.get(wordKey(w));
    if (!old) byKey.set(wordKey(w), { ...w });
    else old.english = [...new Set([...old.english.split("; "), ...w.english.split("; ")])].join("; ");
  }
  return [...byKey.values()];
}
