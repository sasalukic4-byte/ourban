"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { maskContactInfo } from "@/lib/privacy";
import {
  CONTENT_LOCK_DAYS,
  LATE_CANCEL_HOURS,
  LEVELS,
  MAX_QUESTIONNAIRES_PER_MONTH,
  MEETUP_EARLIEST_HOUR,
  MEETUP_LATEST_HOUR,
  NO_SHOW_SUSPENSION_DAYS,
  NO_SHOW_WINDOW_DAYS,
  NO_SHOWS_TO_SUSPEND,
  PHONE_HIDDEN_AFTER_H,
  PHONE_VISIBLE_BEFORE_H,
  POINTS,
  REPORTS_TO_SUSPEND,
  REVIEW_WINDOW_DAYS,
} from "@/lib/rules";
import { FREE_EVENTS, FREE_HIDDEN_SPOTS, FREE_REQUESTS_PER_TRIP, PASS_PLANS } from "@/lib/pass";
import { getT, type T } from "@/i18n/server";
import type { TKey } from "@/i18n/dictionaries";
import type { Lang } from "@/i18n/names";

export type AssistantSource = "ai" | "faq" | "human" | "error";
export type AssistantReply = { text: string; source: AssistantSource; ticketId?: string };

const MODEL = "claude-haiku-5-5";
const API_URL = "https://api.anthropic.com/v1/messages";
const MAX_HISTORY = 6;

const InputSchema = z.object({
  question: z.string().trim().min(2).max(500),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(2000) }))
    .max(20)
    .default([]),
  // Screen name only (a path like "/go-local"), never a query string or user data.
  context: z
    .string()
    .max(60)
    .regex(/^\/[a-z0-9\-/]*$/i)
    .optional(),
});

/** Lowercase, strip diacritics (č ć š ž đ) so Serbian with or without diacritics matches. */
function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/đ/g, "dj")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/**
 * Safety topics never go to the bot: SOS, danger, harassment, reports, feeling unsafe.
 * "prijaviti se" means "sign in" in Serbian, so "se prijavim" is not a report.
 */
const ESCALATION: { topic: string; re: RegExp }[] = [
  { topic: "SOS", re: /\b(sos|hitno|hitan slucaj|emergency|pomoc odmah|upomoc)\b/ },
  { topic: "DANGER", re: /\b(opasn\w*|danger\w*|napad\w*|attack\w*|pretnj\w*|preti\w*|threat\w*|nasilj\w*|violen\w*|prati me|following me|stalk\w*)\b/ },
  { topic: "HARASSMENT", re: /\b(uznemir\w*|harass\w*|maltret\w*|dodiruj\w*|abuse\w*|zlostavlj\w*)\b/ },
  { topic: "UNSAFE", re: /\b(nesigur\w*|nebezbedn\w*|unsafe|not safe|ne osecam se sigurno|uplasen\w*|uplasen|scared|afraid)\b/ },
  { topic: "REPORT", re: /(\breport(ing|ed)?\b|\bprijavljujem\b|(?<!\bse )\bprijavi(m|ti|o|la|li)?\b(?! se\b))/ },
];

function escalationTopic(question: string): string | null {
  const q = norm(question);
  for (const e of ESCALATION) if (e.re.test(q)) return e.topic;
  return null;
}

const FAQ_KEYWORDS: Record<string, string[]> = {
  goLocal: ["go local", "golocal", "zahtev", "request", "dogovor", "insajder", "insider", "upozna", "meet a local", "lokalc", "match", "poklapanj"],
  verification: ["verifik", "verif", "nivo", "level", "dokument", "selfi", "selfie", "licenc", "license", "identitet", "identity", "sms"],
  pass: ["city pass", "pass", "pretplat", "subscription", "cena", "cene", "price", "kosta", "cost", "premium", "plati", "weekend", "besplatn", "free"],
  points: ["bod", "point", "nagrad", "reward", "vaucer", "voucher", "rang", "leaderboard", "legend", "ambassador", "trusted", "newcomer"],
  safety: ["bezbed", "safety", "safe", "sigurn", "javno mesto", "public place", "osoba od poverenja", "trusted contact"],
  reviews: ["ocen", "review", "rating", "zvezdic", "star"],
  report: ["blok", "block", "suspend", "ban", "iskljuc"],
  guided: ["guided", "tura", "ture", "tour", "vodic", "guide", "rezerv", "booking", "book", "povracaj", "refund", "agencij"],
  privacy: ["privatn", "privacy", "podac", "data", "gdpr", "saglasnost", "consent", "ko vidi", "who sees"],
  contact: ["telefon", "phone", "broj", "number", "email", "mejl", "kontakt", "contact", "chat", "cet", "poruk", "message", "link"],
  noShow: ["otkaz", "cancel", "nije dosao", "nije dosla", "no show", "no-show", "nedolaz", "kasn", "late"],
};

function faqAnswer(question: string, t: T): AssistantReply {
  const q = norm(question);
  let best: string | null = null;
  let bestScore = 0;
  for (const [key, words] of Object.entries(FAQ_KEYWORDS)) {
    const score = words.reduce((s, w) => s + (q.includes(w) ? w.length : 0), 0);
    if (score > bestScore) {
      best = key;
      bestScore = score;
    }
  }
  return best ? { text: t(`assistant.faq.${best}` as TKey), source: "faq" } : { text: t("assistant.noAnswer"), source: "faq" };
}

/** System prompt: the FAQ (same text users see) plus the numbers straight from rules.ts / pass.ts. */
function systemPrompt(t: T, lang: Lang, context?: string) {
  const faq = Object.keys(FAQ_KEYWORDS)
    .map((k) => `- ${t(`assistant.faq.${k}` as TKey)}`)
    .join("\n");
  const facts = [
    `City Pass plans (per trip, no auto-renewal, refund if unused within 24 h): ${PASS_PLANS.map((p) => `${p.id} ${p.days} days ${p.people} ${p.people === 1 ? "person" : "people"} €${p.price}`).join(", ")}. Group pass: discounts for everyone in the group and one Go Local request for the whole group (up to 6). The pass does not replace the level 2 identity check.`,
    `Guided bookings: free cancellation up to 24 h before the start; with City Pass "Loš dan" (bad day) once per trip: same-day cancel or move up to 2 h before the start; refund if the tour was not as described (report within 24 h). We hold the money until the tour starts. Agency contacts are shown after payment. "Lični favorit" (City Pass): AI picks the best of 3-5 saved tours from reviews and the quiz.`,
    `Identity check (level 2): path A ID + selfie + liveness via an EU provider; path B 5-minute video call with the team without biometrics; document only = "Dokument proveren", may request only Ourbanites who accept it. Go Local is 18+. Chat locks 7 days after a meetup unless both keep it open.`,
    `Free tier: ${FREE_REQUESTS_PER_TRIP} Go Local request per trip, first ${FREE_HIDDEN_SPOTS} hidden spots, ${FREE_EVENTS} events.`,
    `Points: meetup ${POINTS.meetup}, rating >= ${POINTS.highRatingThreshold} +${POINTS.highRating}, approved spot ${POINTS.spot}, ${POINTS.spotSavesThreshold} saves +${POINTS.spotSaves}, fast reply (< ${POINTS.fastReplyMinutes} min) +${POINTS.fastReply}, paid tour referral ${POINTS.tourReferral}, monthly city top 3 +${POINTS.leaderboardTop3}. Max ${MAX_QUESTIONNAIRES_PER_MONTH} questionnaires a month.`,
    `Levels (lifetime points, never go down): ${LEVELS.map((l) => `${l.id} ${l.min}+ (${l.discount}% voucher discount)`).join(", ")}.`,
    `Meetups only between ${MEETUP_EARLIEST_HOUR}:00 and ${MEETUP_LATEST_HOUR}:00 at listed public places. Late cancel = under ${LATE_CANCEL_HOURS} h. ${NO_SHOWS_TO_SUSPEND} no-shows in ${NO_SHOW_WINDOW_DAYS} days = ${NO_SHOW_SUSPENSION_DAYS}-day suspension. ${REPORTS_TO_SUSPEND} independent reports = temporary suspension.`,
    `Phone visible ${PHONE_VISIBLE_BEFORE_H} h before a meetup, hidden ${PHONE_HIDDEN_AFTER_H} h after. Reviews published together or after ${REVIEW_WINDOW_DAYS} days. ${CONTENT_LOCK_DAYS}-day content lock after 3 rejected entries.`,
  ].join("\n");
  const language = lang === "sr" ? "Serbian (Latin script)" : "English";
  return [
    "You are the in-app help assistant for OURBAN, a travel app in Serbia that connects visitors (Wanderers) with locals (Ourbanites, who host experiences for free and are not guides) and licensed agencies and guides (Pathmakers).",
    `Answer in ${language}, in at most 4 short sentences, plain text without markdown.`,
    "Use only the facts below. If the answer is not covered, say you are not sure and suggest writing to the team. Never invent prices, rules or features.",
    "You cannot see accounts, bookings or personal data and you cannot take actions; explain where in the app the user can do it.",
    "For danger, harassment or reports, tell the user to call the police on 192 or use the SOS button, and that a human on the team takes over.",
    "",
    "FACTS",
    facts,
    "",
    "FAQ",
    faq,
    context ? `\nThe user is on the screen: ${context}` : "",
  ].join("\n");
}

type ApiMessage = { role: "user" | "assistant"; content: string };
type ApiResponse = { content?: { type: string; text?: string }[]; stop_reason?: string };

/** Plain fetch to the Messages API. Returns null on any problem so the caller falls back to the FAQ. */
async function askClaude(system: string, messages: ApiMessage[]): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 600,
        // Short FAQ answers: no thinking, low effort keeps it fast and cheap.
        thinking: { type: "disabled" },
        output_config: { effort: "low" },
        system,
        messages,
      }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("assistant: Messages API error", res.status);
      return null;
    }
    const data = (await res.json()) as ApiResponse;
    if (data.stop_reason === "refusal") return null;
    const text = (data.content ?? [])
      .filter((b) => b.type === "text" && typeof b.text === "string")
      .map((b) => b.text)
      .join("")
      .trim();
    return text || null;
  } catch (err) {
    console.error("assistant: request failed", err instanceof Error ? err.name : "unknown");
    return null;
  }
}

/**
 * 24/7 assistant. Order: safety escalation to a human (ticket) -> Claude Haiku if
 * ANTHROPIC_API_KEY is set -> built-in bilingual FAQ. Only the masked question, the
 * masked recent turns and the screen path are sent; no name, email, phone or location.
 */
export async function askAssistant(input: { question: string; history?: { role: "user" | "assistant"; text: string }[]; context?: string }): Promise<AssistantReply> {
  const user = await requireUser();
  const { t, lang } = await getT();
  const parsed = InputSchema.safeParse(input);
  if (!parsed.success) return { text: t("assistant.errEmpty"), source: "error" };
  const question = maskContactInfo(parsed.data.question).text;

  const topic = escalationTopic(parsed.data.question);
  if (topic) {
    const ticket = await db.supportTicket.create({ data: { userId: user.id, question, topic } });
    return { text: t("assistant.escalated", { id: ticket.id.slice(-6).toUpperCase() }), source: "human", ticketId: ticket.id };
  }

  const history: ApiMessage[] = parsed.data.history
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role, content: maskContactInfo(m.text).text }))
    .filter((m) => m.content.trim().length > 0);
  while (history.length && history[0].role !== "user") history.shift();

  const ai = await askClaude(systemPrompt(t, lang, parsed.data.context), [...history, { role: "user", content: question }]);
  if (ai) return { text: ai, source: "ai" };
  return faqAnswer(parsed.data.question, t);
}
