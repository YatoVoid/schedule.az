import { cookies, headers } from "next/headers";
import { cache } from "react";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, makeT, type Dictionary, type Locale } from "./core";
import { dictionaries } from "./dictionaries";

export const getLocale = cache(async (): Promise<Locale> => {
  try {
    const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
    if (isLocale(chosen)) return chosen;
    // First visit: follow the browser, Azerbaijani otherwise.
    const accept = (await headers()).get("accept-language") ?? "";
    const preferred = accept.split(",").map((p) => p.trim().slice(0, 2).toLowerCase()).find(isLocale);
    return preferred ?? DEFAULT_LOCALE;
  } catch {
    // Outside a request (scripts, the reminder loop).
    return DEFAULT_LOCALE;
  }
});

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function tFor(locale: Locale) {
  return makeT(locale, dictionaries[locale]);
}

export async function getT() {
  return tFor(await getLocale());
}
