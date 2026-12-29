"use client";

import { createContext, useContext, useMemo } from "react";
import { makeT, type Dictionary, type Locale, type T } from "./core";

const Context = createContext<T | null>(null);

// Only the active language is sent to the browser.
export function I18nProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: React.ReactNode;
}) {
  const t = useMemo(() => makeT(locale, dictionary), [locale, dictionary]);
  return <Context.Provider value={t}>{children}</Context.Provider>;
}

export function useT(): T {
  const t = useContext(Context);
  if (!t) throw new Error("useT needs I18nProvider");
  return t;
}
