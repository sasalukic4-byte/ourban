/**
 * Business rules in one place, so the product and the business model match.
 *
 * Revenue streams:
 * 1. Commission on agency tours booked through the platform (agency pays it).
 * 2. Premium pass for tourists (discounts at partners).
 * 3. Aggregated, anonymous city insights for partners.
 * Meetups with locals are free: locals earn points instead of money.
 */

/** Default commission we take from partner agencies (per agency it can differ, see Agency.commissionRate). */
export const DEFAULT_AGENCY_COMMISSION = 0.12;

/** Points locals earn. Tour points are granted only when the TOURIST confirms the tour happened. */
export const POINTS = {
  confirmedTour: 50,
  fiveStarBonus: 20,
  localTip: 15,
  survey: 30,
} as const;

/** Anti-abuse: max tours per local per tourist that earn points (prevents friends farming points). */
export const MAX_REWARDED_TOURS_PER_PAIR = 1;

export function agencyQuote(price: number, groupSize: number, commissionRate: number) {
  const total = price * groupSize;
  return { total, commission: Math.round(total * commissionRate) };
}

/**
 * Premium pass plans. PRICES ARE WORKING ASSUMPTIONS (not decided yet):
 * change them here and the whole app follows.
 * Yearly = 12 x monthly with 20% off; one-trip pass is the entry product.
 */
export const MONTHLY_PRICE = 4.99;

export const PREMIUM_PLANS = [
  { id: "trip", name: "Pass za putovanje", days: 7, price: 6.99, note: "jednokratno, 7 dana" },
  { id: "monthly", name: "Mesečni", days: 30, price: MONTHLY_PRICE, note: "obnavlja se mesečno" },
  {
    id: "yearly",
    name: "Godišnji",
    days: 365,
    price: Math.round(MONTHLY_PRICE * 12 * 0.8 * 100) / 100,
    note: "20% jeftinije od mesečnog",
  },
] as const;

export type PremiumPlanId = (typeof PREMIUM_PLANS)[number]["id"];

/** Partner perks for premium users. Partner names are placeholders until deals are signed. */
export const PREMIUM_PERKS = [
  { emoji: "🚕", title: "Taxi aplikacija", benefit: "-15% na prvih 5 vožnji", code: "LOKALAC-TAXI15" },
  { emoji: "🚗", title: "Rent-a-car", benefit: "-10% na najam", code: "LOKALAC-CAR10" },
  { emoji: "🏨", title: "Smeštaj", benefit: "-8% na partnerske apartmane i hostele", code: "LOKALAC-STAY8" },
  { emoji: "🧳", title: "Ostava za prtljag", benefit: "prvi dan besplatno na železničkim i autobuskim stanicama", code: "LOKALAC-BAG" },
  { emoji: "☕", title: "Kafići i restorani", benefit: "-10% u partnerskim lokalima", code: "LOKALAC-EAT10" },
  { emoji: "🚫", title: "Bez reklama", benefit: "čista aplikacija, bez sponzorisanih mesta", code: null },
] as const;

export function isPremium(user: { premiumUntil: Date | null }, now = new Date()) {
  return !!user.premiumUntil && user.premiumUntil > now;
}

export function formatEur(n: number) {
  return `${n.toFixed(n % 1 === 0 ? 0 : 2)} €`;
}
