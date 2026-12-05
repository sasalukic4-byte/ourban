/**
 * All UI text, split by area. Each area file exports { sr, en } where `en` must
 * have the same shape as `sr` (TypeScript enforces it), so a missing translation
 * is a compile error. Adding a language = adding one more key per file.
 */
import common from "./dict/common";
import landing from "./dict/landing";
import auth from "./dict/auth";
import verify from "./dict/verify";
import quiz from "./dict/quiz";
import wrapped from "./dict/wrapped";
import explore from "./dict/explore";
import pass from "./dict/pass";
import profile from "./dict/profile";
import safety from "./dict/safety";
import golocal from "./dict/golocal";
import meetups from "./dict/meetups";
import guided from "./dict/guided";
import pro from "./dict/pro";
import admin from "./dict/admin";
import insider from "./dict/insider";
import spots from "./dict/spots";
import assistant from "./dict/assistant";
import partners from "./dict/partners";
import type { Lang } from "./names";

const areas = { common, landing, auth, verify, quiz, wrapped, explore, pass, profile, safety, golocal, meetups, guided, pro, admin, insider, spots, assistant, partners };

type Areas = typeof areas;
export type Messages = { [K in keyof Areas]: Areas[K]["sr"] };

function pick(lang: Lang): Messages {
  return Object.fromEntries(Object.entries(areas).map(([k, v]) => [k, v[lang]])) as Messages;
}

export const dictionaries: Record<Lang, Messages> = { sr: pick("sr"), en: pick("en") };

type Leaves<T, P extends string = ""> = {
  [K in keyof T & (string | number)]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & (string | number)];

/** Every valid translation key, e.g. "common.nav.explore". */
export type TKey = Leaves<Messages>;

export function lookup(messages: Messages, key: string): string {
  let cur: unknown = messages;
  for (const part of key.split(".")) {
    if (cur && typeof cur === "object" && part in (cur as object)) cur = (cur as Record<string, unknown>)[part];
    else return key;
  }
  return typeof cur === "string" ? cur : key;
}
