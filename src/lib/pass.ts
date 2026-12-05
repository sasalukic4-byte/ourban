/**
 * City Pass (premium) and the money side of the product.
 * Prices are starting assumptions from the concept doc (validated by the survey):
 * change them here and the whole app follows.
 *
 * Revenue: City Pass sales (main) · commission on Guided bookings · partner fees
 * for sponsored cards / redeemed discounts · subscription to anonymous aggregate reports.
 */
import type { Dimension } from "./matching";

/**
 * Bought per trip, no auto-renewal, refund if unused within 24h. Group passes: one Wanderer buys,
 * partner discounts apply to everyone in the group, and a Go Local request covers the whole group
 * with one Ourbanite (up to 6 people). Only 14% of survey respondents travel alone.
 */
export const PASS_PLANS = [
  { id: "weekend", days: 3, price: 5.99, people: 1 },
  { id: "weekend2", days: 3, price: 8.99, people: 2 },
  { id: "weekendGroup", days: 3, price: 14.99, people: 4 },
  { id: "week", days: 7, price: 12.99, people: 1 },
  { id: "year", days: 365, price: 39.99, people: 1 },
] as const;
export type PassPlanId = (typeof PASS_PLANS)[number]["id"];

/** Refund window after purchase, if the pass was not used (no Go Local request, no partner code). */
export const PASS_REFUND_HOURS = 24;

/** Go Local group size: 1-4 normally, up to 6 with a group pass. */
export function maxGroupSize(user: { passUntil: Date | null; passPeople?: number | null } | null | undefined, now = new Date()) {
  return hasPass(user, now) && (user?.passPeople ?? 1) >= 4 ? 6 : 4;
}

export function canRefundPass(
  user: { passUntil: Date | null; passPurchasedAt?: Date | null },
  usedSincePurchase: boolean,
  now = new Date(),
) {
  if (!user.passPurchasedAt || !hasPass(user, now) || usedSincePurchase) return false;
  return now.getTime() - user.passPurchasedAt.getTime() <= PASS_REFUND_HOURS * 3600_000;
}

/** Free tier limits */
export const FREE_REQUESTS_PER_TRIP = 1;
export const FREE_HIDDEN_SPOTS = 2;
export const FREE_EVENTS = 3;

export function hasPass(user: { passUntil: Date | null } | null | undefined, now = new Date()) {
  return !!user?.passUntil && user.passUntil > now;
}

/** Guarantee: if an Insider does not show up, the Explorer gets a free Weekend Pass. */
export const NO_SHOW_COMPENSATION_PLAN: PassPlanId = "weekend";

/**
 * Partner discounts for City Pass holders, ordered by what the survey asked for most
 * (accommodation 74%, restaurants 64%, taxi 48%). Public transport in Belgrade is free
 * since 1. 1. 2025, so it is not a pass argument. At least one museum or event is included
 * (city-card buyers value free entry most). Partner names stay placeholders until deals are signed.
 *
 * Same-price rule: a partner's price for pass holders may not be higher than its price for other
 * guests before the discount (mystery-shopping checks, removal for breaking it).
 *
 * `avg` is the assumed typical spend per use in EUR, used by the savings calculator.
 */
export const PARTNER_PERKS = [
  { id: "stay", emoji: "🛏️", discount: "-15%", rate: 0.15, avg: 30, code: "PASS-STAY15" },
  { id: "food", emoji: "🍽️", discount: "-10%", rate: 0.1, avg: 15, code: "PASS-EAT10" },
  { id: "taxi", emoji: "🚕", discount: "-15%", rate: 0.15, avg: 8, code: "PASS-TAXI15" },
  { id: "museum", emoji: "🏛️", discount: "0 €", rate: 1, avg: 5, code: "PASS-MUSEUM" },
  { id: "luggage", emoji: "🧳", discount: "1. dan / day 1", rate: 1, avg: 5, code: "PASS-BAG" },
  { id: "car", emoji: "🚗", discount: "-10%", rate: 0.1, avg: 35, code: "PASS-CAR10" },
] as const;
export type PerkId = (typeof PARTNER_PERKS)[number]["id"];

/** Savings calculator input: how many times the Wanderer expects to use each partner on this trip. */
export type SavingsPlan = Partial<Record<PerkId, number>>;

/**
 * "Pass se isplati već na prvom ručku": what the trip plan saves with partner discounts, against the pass price.
 * Per-person perks (meals, museum) count for everyone the pass covers; shared ones (room, taxi, car, luggage) once.
 */
export function passSavings(planId: PassPlanId, uses: SavingsPlan) {
  const plan = PASS_PLANS.find((p) => p.id === planId) ?? PASS_PLANS[0];
  const perPerson = new Set<PerkId>(["food", "museum"]);
  let saved = 0;
  const lines: { id: PerkId; uses: number; saved: number }[] = [];
  for (const perk of PARTNER_PERKS) {
    const n = Math.max(0, Math.floor(uses[perk.id] ?? 0));
    if (!n) continue;
    const people = perPerson.has(perk.id) ? plan.people : 1;
    const v = Math.round(n * people * perk.avg * perk.rate * 100) / 100;
    lines.push({ id: perk.id, uses: n, saved: v });
    saved += v;
  }
  saved = Math.round(saved * 100) / 100;
  return { saved, price: plan.price, net: Math.round((saved - plan.price) * 100) / 100, paysOff: saved >= plan.price, lines };
}

/** Guided tours: partner discount for pass holders where the Pro Guide offers one. */
export const PASS_TOUR_DISCOUNT = 0.1;

/**
 * Own sponsored recommendations (no ad network, no tracking): a local business pays us,
 * the card is shown in the free tier only if it fits the user's quiz. Pass holders do not
 * see the card but get the same partner's discount.
 */
export const SPONSORED = [
  { id: "kafana", category: "food" as Dimension, emoji: "🍷", name: "Kafana Tri šešira", city: "Beograd" },
  { id: "splav", category: "nightlife" as Dimension, emoji: "🎶", name: "Splav Hot Mess", city: "Beograd" },
  { id: "bike", category: "sport" as Dimension, emoji: "🚲", name: "Bike rent Ušće", city: "Beograd" },
  { id: "galerija", category: "art" as Dimension, emoji: "🖼️", name: "Galerija Podroom", city: "Novi Sad" },
  { id: "fruska", category: "nature" as Dimension, emoji: "🌲", name: "Fruška gora e-bike", city: "Novi Sad" },
  { id: "burek", category: "food" as Dimension, emoji: "🥐", name: "Pekara Kod Bate", city: "Niš" },
];

/** Daily city events. Free: basic list. Pass: personalised by quiz. Static demo data. */
export const EVENTS = [
  { id: "e1", city: "Beograd", category: "nightlife" as Dimension, emoji: "🎷", time: "21:00", title: { sr: "Džez veče u Dorćol Platzu", en: "Jazz night at Dorćol Platz" } },
  { id: "e2", city: "Beograd", category: "food" as Dimension, emoji: "🧆", time: "11:00", title: { sr: "Pijaca Kalenić: degustacija sireva", en: "Kalenić market: cheese tasting" } },
  { id: "e3", city: "Beograd", category: "history" as Dimension, emoji: "🏰", time: "17:00", title: { sr: "Besplatna šetnja Kalemegdanom", en: "Free Kalemegdan walk" } },
  { id: "e4", city: "Beograd", category: "art" as Dimension, emoji: "🎨", time: "19:00", title: { sr: "Otvaranje izložbe u Kvaki 22", en: "Exhibition opening at Kvaka 22" } },
  { id: "e5", city: "Beograd", category: "sport" as Dimension, emoji: "🛶", time: "09:00", title: { sr: "Kajak na Savi za početnike", en: "Beginner kayaking on the Sava" } },
  { id: "e6", city: "Beograd", category: "hidden" as Dimension, emoji: "🗝️", time: "18:00", title: { sr: "Krovovi Savamale (mala grupa)", en: "Savamala rooftops (small group)" } },
  { id: "e7", city: "Novi Sad", category: "art" as Dimension, emoji: "🎭", time: "20:00", title: { sr: "Predstava u Srpskom narodnom pozorištu", en: "Play at the Serbian National Theatre" } },
  { id: "e8", city: "Novi Sad", category: "nature" as Dimension, emoji: "🌅", time: "18:30", title: { sr: "Zalazak sunca na Štrandu", en: "Sunset at Štrand beach" } },
  { id: "e9", city: "Novi Sad", category: "nightlife" as Dimension, emoji: "🎸", time: "22:00", title: { sr: "Svirka u Fabrici", en: "Live gig at Fabrika" } },
  { id: "e10", city: "Novi Sad", category: "history" as Dimension, emoji: "🏰", time: "16:00", title: { sr: "Podzemni hodnici Petrovaradina", en: "Petrovaradin underground tunnels" } },
  { id: "e11", city: "Niš", category: "food" as Dimension, emoji: "🌶️", time: "12:00", title: { sr: "Festival leskovačkog roštilja (gostovanje)", en: "Barbecue festival pop-up" } },
  { id: "e12", city: "Niš", category: "history" as Dimension, emoji: "💀", time: "10:00", title: { sr: "Ćele kula sa istoričarem", en: "Skull Tower with a historian" } },
  { id: "e13", city: "Niš", category: "nightlife" as Dimension, emoji: "🎤", time: "21:30", title: { sr: "Kafana veče na Kopitarevoj", en: "Kafana night on Kopitareva" } },
];

// ---------------------------------------------------------------------------
// Guided bookings
// ---------------------------------------------------------------------------

export const DEFAULT_COMMISSION = 0.12;

export function bookingQuote(price: number, groupSize: number, commissionRate: number, withPass: boolean) {
  const gross = price * groupSize;
  const discount = withPass ? Math.round(gross * PASS_TOUR_DISCOUNT) : 0;
  const total = gross - discount;
  return { gross, discount, total, commission: Math.round(total * commissionRate) };
}

/**
 * Simulated Pro Guide payout (Airbnb-style): tours up to 3 days are paid 24h after the start;
 * longer tours 50% at the start and the rest at the halfway point.
 */
export function payoutSchedule(startsAt: Date, durationMinutes: number, netAmount: number) {
  const H = 3600_000;
  if (durationMinutes <= 3 * 1440) {
    return [{ at: new Date(startsAt.getTime() + 24 * H), amount: netAmount }];
  }
  const half = Math.round(netAmount / 2);
  return [
    { at: startsAt, amount: half },
    { at: new Date(startsAt.getTime() + (durationMinutes * 60_000) / 2), amount: netAmount - half },
  ];
}
