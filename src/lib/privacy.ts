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

/** Small profanity / advertising filter for Ourbanite content (a moderator still reviews everything). */
const PROFANITY = /\b(jebem|jebi|jebo|pick[aeiu]|pičk[aeiu]|kurac|kurc|govn[oa]|sranje|debil|kreten|idiot|fuck|shit|bitch|asshole|bastard|dick)\w*/i;
const ADVERTISING = /\b(popust\w*|akcij[ae]|kupi|naruči|poruči|najjeftinij\w*|besplatn[oa] piće|discount|promo\w*|buy now|call now|best price|cheapest)\b/i;

export type ContentFlag = "contact" | "profanity" | "advertising" | "vague" | "duplicate";

/**
 * "AI ocena opisa" (demo heuristic, no external call): a useful description has concrete
 * details: numbers (time, price, house number), a street or landmark word, or an opening hour.
 * Vague texts ("super mesto, preporuka") get the flag "vague" for the moderator.
 */
const CONCRETE = /\d|\b(ulic\w*|ul\.|trg\w*|kej\w*|bulevar\w*|pijac\w*|most\w*|ugao|ugl\w*|kod|pored|iza|ispod|preko puta|radi|otvoren\w*|dinar\w*|rsd|eur|€|street|square|corner|next to|behind|opens?|open until|price)\b/i;
const VAGUE_WORDS = /\b(super|odlično|najbolje|preporuka|lepo|kul|top|amazing|great|nice|best|awesome)\b/gi;

export function descriptionIsVague(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const hype = (text.match(VAGUE_WORDS) ?? []).length;
  return !CONCRETE.test(text) || (words.length < 25 && hype >= 3);
}

export function contentFlags(text: string, opts: { description?: string } = {}): ContentFlag[] {
  const flags: ContentFlag[] = [];
  if (findContactInfo(text).length > 0) flags.push("contact");
  if (PROFANITY.test(text)) flags.push("profanity");
  if (ADVERTISING.test(text)) flags.push("advertising");
  if (opts.description !== undefined && descriptionIsVague(opts.description)) flags.push("vague");
  return flags;
}
