"use client";

import { createContext, useContext, useMemo } from "react";
import { dictionaries, lookup, type TKey } from "./dictionaries";
import { interpolate, type Vars } from "./format";
import type { Lang } from "./names";

const LangContext = createContext<Lang>("sr");

export function I18nProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

/** Client-side translations: same keys and dictionaries as the server's getT(). */
export function useT() {
  const lang = useContext(LangContext);
  return useMemo(() => {
    const messages = dictionaries[lang];
    const t = (key: TKey, vars?: Vars) => interpolate(lookup(messages, key), lang, vars);
    return { t, lang };
  }, [lang]);
}
