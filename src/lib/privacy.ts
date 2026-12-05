/**
 * Until a booking is paid, chat messages may not contain contact details.
 * This protects users (no pressure to move to unverified channels, no off-platform
 * payments without protection) and the business (commission is not bypassed).
 */
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// 7+ digits, optionally separated by spaces, dots, dashes, slashes, parens; optional leading +
const PHONE = /\+?\d[\d\s().\/-]{5,}\d/g;
const HANDLE = /(^|\s)@[A-Za-z0-9_.]{3,}/g;
const MESSENGER = /\b(whats\s?app|viber|telegram|instagram|insta|signal)\b/gi;

export const MASK = "[skriveno do plaćanja]";

export function maskContactInfo(text: string): { text: string; masked: boolean } {
  let masked = false;
  const mark = (replacement: string) => () => {
    masked = true;
    return replacement;
  };
  let out = text.replace(EMAIL, mark(MASK));
  out = out.replace(PHONE, (m) => {
    const digits = m.replace(/\D/g, "");
    if (digits.length < 7) return m; // dates, prices, times stay
    masked = true;
    return MASK;
  });
  out = out.replace(HANDLE, (_m, pre: string) => {
    masked = true;
    return `${pre}${MASK}`;
  });
  out = out.replace(MESSENGER, mark(MASK));
  return { text: out, masked };
}
