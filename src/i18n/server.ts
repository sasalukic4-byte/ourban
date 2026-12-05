import "server-only";
import { cookies, headers } from "next/headers";
import { dictionaries, lookup, type TKey } from "./dictionaries";
import { interpolate, type Vars } from "./format";
import { isLang, type Lang } from "./names";

export const LANG_COOKIE = "lang";

/** Cookie first; on the first visit we suggest the phone/browser language (Accept-Language). */
export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(c)) return c;
  const accept = ((await headers()).get("accept-language") ?? "").toLowerCase();
  return /^(sr|hr|bs|sh|cnr|me)\b/.test(accept) ? "sr" : "en";
}

export type T = (key: TKey, vars?: Vars) => string;

export async function getT(): Promise<{ t: T; lang: Lang }> {
  const lang = await getLang();
  const messages = dictionaries[lang];
  return { lang, t: (key, vars) => interpolate(lookup(messages, key), lang, vars) };
}
