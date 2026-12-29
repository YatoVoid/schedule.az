// Translation without a library. The English sentence is the key, so a
// missing entry degrades to readable English, and server actions can keep
// returning plain English errors that the client translates on display.
// scripts/check-i18n.ts fails if any key in the source lacks az or ru.

export const LOCALES = ["az", "en", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "az";
export const LOCALE_COOKIE = "lang";

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

export type PluralForms = { one: string; few?: string; many?: string; other: string };
export type Dictionary = { text: Record<string, string>; plural: Record<string, PluralForms> };
export type Vars = Record<string, string | number>;

function fill(s: string, vars?: Vars) {
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}

export type T = {
  (key: string, vars?: Vars): string;
  // Counted nouns: t.n(3, "place") -> "3 places" / "3 места" / "3 məkan".
  n: (count: number, key: string) => string;
  locale: Locale;
};

export function makeT(locale: Locale, dict: Dictionary): T {
  const rules = new Intl.PluralRules(locale);
  const t = ((key: string, vars?: Vars) => fill(dict.text[key] ?? key, vars)) as T;
  t.n = (count, key) => {
    const forms = dict.plural[key] ?? { one: `{count} ${key}`, other: `{count} ${key}s` };
    const form = forms[rules.select(count) as keyof PluralForms] ?? forms.other;
    return fill(form, { count });
  };
  t.locale = locale;
  return t;
}
