// Copies stroke-order data into public/hanzi so the site serves it itself.
// File names are character codes, which work safely on every server.
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";

const from = new URL("../node_modules/hanzi-writer-data/", import.meta.url);
const to = new URL("../public/hanzi/", import.meta.url);
mkdirSync(to, { recursive: true });

for (const name of readdirSync(from)) {
  if (name === "ARPHICPL.TXT") copyFileSync(new URL(name, from), new URL(name, to));
  const char = name.replace(/\.json$/, "");
  if (name.endsWith(".json") && [...char].length === 1)
    copyFileSync(new URL(encodeURIComponent(name), from), new URL(`${char.codePointAt(0).toString(16)}.json`, to));
}
