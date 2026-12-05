/**
 * Contact details in user content.
 * - Chat: messages with a phone number, email, link or messenger handle are BLOCKED
 *   until both sides confirmed the meetup slot (concept doc, trust rule 2).
 * - Public text (bios, spots, reviews) and anything sent to the AI assistant is MASKED.
 * This protects users (no pressure to move to unverified channels) and keeps
 * Guided payments on the platform.
 */
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// 7+ digits, optionally separated by spaces, dots, dashes, slashes, parens; optional leading +
const PHONE = /\+?\d[\d\s().\/-]{5,}\d/g;
const LINK = /\b((https?:\/\/|www\.)\S+|[a-z0-9-]+\.(com|rs|net|org|io|me|app|link|ly)(\/\S*)?)\b/gi;
const HANDLE = /(^|\s)@[A-Za-z0-9_.]{3,}/g;
const MESSENGER = /\b(whats\s?app|viber|telegram|instagram|insta|signal|snapchat|tiktok)\b/gi;

export const MASK = "[•••]";

export type ContactKind = "email" | "phone" | "link" | "handle";

function phoneMatches(text: string) {
  return (text.match(PHONE) ?? []).filter((m) => m.replace(/\D/g, "").length >= 7);
}

/** Which kinds of contact details a text contains (empty = clean). */
export function findContactInfo(text: string): ContactKind[] {
  const kinds: ContactKind[] = [];
  if (new RegExp(EMAIL.source, "i").test(text)) kinds.push("email");
  if (phoneMatches(text).length > 0) kinds.push("phone");
  const withoutEmails = text.replace(EMAIL, "");
  if (new RegExp(LINK.source, "i").test(withoutEmails)) kinds.push("link");
  if (new RegExp(HANDLE.source).test(text) || new RegExp(MESSENGER.source, "i").test(text)) kinds.push("handle");
  return kinds;
}

export function maskContactInfo(text: string): { text: string; masked: boolean } {
  let masked = false;
  const mark = () => {
    masked = true;
    return MASK;
  };
  let out = text.replace(EMAIL, mark);
  out = out.replace(PHONE, (m) => {
    const digits = m.replace(/\D/g, "");
    if (digits.length < 7) return m; // dates, prices, times stay
    masked = true;
    return MASK;
  });
  out = out.replace(LINK, mark);
  out = out.replace(HANDLE, (_m, pre: string) => {
    masked = true;
    return `${pre}${MASK}`;
  });
  out = out.replace(MESSENGER, mark);
  return { text: out, masked };
}

/** Very small profanity / advertising filter for Insider content (moderator still reviews). */
const PROFANITY = /\b(jebem|jebi|picka|pička|kurac|govno|fuck|shit|bitch)\w*/i;
const ADVERTISING = /\b(popust|akcija|kupi|naruči|discount|promo|buy now|call now)\b/i;

export type ContentFlag = "contact" | "profanity" | "advertising";

export function contentFlags(text: string): ContentFlag[] {
  const flags: ContentFlag[] = [];
  if (findContactInfo(text).length > 0) flags.push("contact");
  if (PROFANITY.test(text)) flags.push("profanity");
  if (ADVERTISING.test(text)) flags.push("advertising");
  return flags;
}
