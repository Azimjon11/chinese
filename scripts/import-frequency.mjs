// Loads how common each word is (data/zh-frequency.tsv) so common words rank first.
// Run after import-dictionary, with SUPABASE_SECRET_KEY set. Never commit that key.
import { readFileSync } from "node:fs";

const URL_ = "https://grvbrjxcbadsbzcplonb.supabase.co";
const KEY = process.env.SUPABASE_SECRET_KEY;
if (!KEY) { console.error("Set SUPABASE_SECRET_KEY first"); process.exit(1); }

const rows = readFileSync(new URL("../data/zh-frequency.tsv", import.meta.url), "utf8")
  .split("\n").filter(Boolean).map((l) => l.trim().split("\t"));

for (let i = 0; i < rows.length; i += 2000) {
  const data = Object.fromEntries(rows.slice(i, i + 2000).map(([w, f]) => [w, Number(f)]));
  const res = await fetch(`${URL_}/rest/v1/rpc/set_frequencies`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ data }),
  });
  if (!res.ok) { console.error(`\n${res.status} ${await res.text()}`); process.exit(1); }
  process.stdout.write(`\r${Math.min(i + 2000, rows.length)} / ${rows.length}`);
}
console.log("\nDone");
