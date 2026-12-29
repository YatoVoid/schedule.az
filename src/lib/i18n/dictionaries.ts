import type { Dictionary, Locale } from "./core";
import { az } from "./az";
import { ru } from "./ru";

// English is the key itself; only its irregular plurals would need entries.
export const dictionaries: Record<Locale, Dictionary> = { az, en: { text: {}, plural: {} }, ru };
