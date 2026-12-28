// Downloads CC-CEDICT and loads it into Supabase. Run once on your own computer.
// Needs the SECRET key in the SUPABASE_SECRET_KEY environment variable. Never commit that key.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const URL_ = "https://grvbrjxcbadsbzcplonb.supabase.co";
const SOURCE = "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz";
const KEY = process.env.SUPABASE_SECRET_KEY;
const file = process.argv.find((a) => a.endsWith(".txt"));
const dryRun = process.argv.includes("--dry-run");

const MARKS = { a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", "ü": "ǖǘǚǜ" };

export function toneMarks(syllable) {
  const s = syllable.replace(/u:/g, "ü").replace(/U:/g, "Ü");
  const m = s.match(/^(.*?)([1-5])$/);
  if (!m) return s;
  const [, body, tone] = m;
  if (tone === "5") return body;
  const low = body.toLowerCase();
  let at = low.indexOf("a");
  if (at < 0) at = low.indexOf("e");
  if (at < 0) at = low.indexOf("ou");
  if (at < 0) for (let i = low.length - 1; i >= 0; i--) if ("iouü".includes(low[i])) { at = i; break; }
  if (at < 0) return body;
  const mark = MARKS[low[at]][Number(tone) - 1];
  return body.slice(0, at) + (body[at] === low[at] ? mark : mark.toUpperCase()) + body.slice(at + 1);
}

export function parse(text) {
  const out = new Map();
  for (const line of text.split("\n")) {
    const m = line.trim().match(/^(\S+) (\S+) \[([^\]]*)\] \/(.+)\/$/);
    if (!m || line.startsWith("#")) continue;
    const [, traditional, simplified, numeric, defs] = m;
    const key = `${simplified}|${traditional}|${numeric}`;
    const meaning = defs.split("/").join("; ");
    const old = out.get(key);
    if (old) { old.meaning += "; " + meaning; continue; }
    out.set(key, {
      entry: {
        simplified, traditional,
        pinyin: numeric.split(" ").map(toneMarks).join(" "),
        pinyin_numeric: numeric,
        pinyin_search: numeric.toLowerCase().replace(/u:/g, "u").replace(/[^a-z]/g, ""),
      },
      meaning,
    });
  }
  return [...out.values()];
}

async function api(path, method, body, prefer) {
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    method,
    headers: { apikey: KEY, "Content-Type": "application/json", ...(prefer && { Prefer: prefer }) },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function main() {
  let text;
  if (file) text = readFileSync(file, "utf8");
  else {
    const res = await fetch(SOURCE);
    if (!res.ok) throw new Error(`Download failed: ${res.status}`);
    text = gunzipSync(Buffer.from(await res.arrayBuffer())).toString("utf8");
  }
  const rows = parse(text);
  console.log(`Read ${rows.length} entries`);
  if (dryRun) return console.log(rows.slice(0, 3));
  if (!KEY) throw new Error("Set SUPABASE_SECRET_KEY first");

  await api("entries?pinyin_numeric=like.sample:*", "DELETE"); // remove the starter rows
  for (let i = 0; i < rows.length; i += 1000) {
    const batch = rows.slice(i, i + 1000);
    const saved = await api("entries?on_conflict=simplified,traditional,pinyin_numeric", "POST",
      batch.map((r) => r.entry), "resolution=merge-duplicates,return=representation");
    const ids = new Map(saved.map((e) => [`${e.simplified}|${e.traditional}|${e.pinyin_numeric}`, e.id]));
    await api("meanings?on_conflict=entry_id,lang", "POST",
      batch.map(({ entry: e, meaning }) => ({
        entry_id: ids.get(`${e.simplified}|${e.traditional}|${e.pinyin_numeric}`), lang: "en", meaning,
      })), "resolution=merge-duplicates");
    process.stdout.write(`\r${Math.min(i + 1000, rows.length)} / ${rows.length}`);
  }
  console.log("\nDone");
}

main().catch((e) => { console.error(e.message); process.exit(1); });
