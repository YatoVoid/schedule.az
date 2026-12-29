// Fails when a string shown to people lacks an Azerbaijani or Russian entry.
// Run: npx tsx scripts/check-i18n.ts
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { dictionaries } from "../src/lib/i18n/dictionaries";
import { PRIVACY, TERMS } from "../src/lib/legal";
import { BUSINESS_CATEGORIES } from "../src/lib/categories";
import { CATEGORY_GROUPS } from "../src/lib/category-groups";

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return e.name === "i18n" ? [] : files(path);
    return /\.tsx?$/.test(e.name) ? [path] : [];
  });
}

const STRING = `"((?:[^"\\\\\\n]|\\\\.)*)"`;
const PATTERNS = [
  // t("...") and t(cond ? "a" : "b")
  new RegExp(`(?<![\\w.])t\\(\\s*${STRING}`, "g"),
  new RegExp(`(?<![\\w.])t\\([^()"]*\\?\\s*${STRING}\\s*:\\s*${STRING}`, "g"),
  // Server action errors and warnings, translated by the caller.
  new RegExp(`(?:error|warning|message):\\s*${STRING}`, "g"),
  new RegExp(`_(?:REQUIRED|WARNING|ERROR)\\s*=\\s*${STRING}`, "g"),
  new RegExp(`(?:message = |SendBudgetError\\()${STRING}`, "g"),
  new RegExp(`z\\.[^\\n]*\\.(?:min|max|length|regex|email|refine)\\([^\\n]*?,\\s*${STRING}`, "g"),
];

const keys = new Set<string>(BUSINESS_CATEGORIES);
for (const g of CATEGORY_GROUPS) keys.add(g.label);
// Strings that reach t() through a variable.
for (const k of ["Explore", "Bookings", "Saved", "Profile", "Pending", "Confirmed", "Declined", "Cancelled", "Completed", "Owner", "Staff",
  "We can't send more messages today. Try again tomorrow.", "Too many codes requested. Try again later."]) keys.add(k);
const plurals = new Set<string>();

for (const file of files("src")) {
  const source = readFileSync(file, "utf8");
  for (const pattern of PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      for (const raw of match.slice(1)) if (raw) keys.add(JSON.parse(`"${raw}"`));
    }
  }
  for (const match of source.matchAll(/t\.n\([^()]*?(?:\([^()]*\))?[^()]*?,\s*"(\w+)"\)/g)) plurals.add(match[1]);
}

let missing = 0;
for (const locale of ["az", "ru"] as const) {
  const lost = [...keys].filter((k) => !(k in dictionaries[locale].text));
  const lostPlural = [...plurals].filter((k) => !(k in dictionaries[locale].plural));
  missing += lost.length + lostPlural.length;
  for (const k of lost) console.log(`${locale} ${JSON.stringify(k)}`);
  for (const k of lostPlural) console.log(`${locale} plural ${k}`);
  for (const [key, value] of Object.entries(dictionaries[locale].text)) {
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    if (holes(key) !== holes(value)) {
      console.log(`${locale} placeholders differ: ${JSON.stringify(key)}`);
      missing++;
    }
  }
}
for (const doc of [PRIVACY, TERMS]) {
  if (doc.az.sections.length !== doc.en.sections.length || doc.ru.sections.length !== doc.en.sections.length) missing++;
}

console.log(`${keys.size} strings, ${plurals.size} plurals, ${missing} missing`);
process.exit(missing ? 1 : 0);
