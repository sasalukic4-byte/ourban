/**
 * City Pass (premium) and the money side of the product.
 * Prices are starting assumptions from the concept doc (validated by the survey):
 * change them here and the whole app follows.
 *
 * Revenue: City Pass sales (main) · commission on Guided bookings · partner fees
 * for sponsored cards / redeemed discounts · subscription to anonymous aggregate reports.
 */
import type { Dimension } from "./matching";

export const PASS_PLANS = [
  { id: "weekend", days: 3, price: 5.99 },
  { id: "week", days: 7, price: 12.99 },
  { id: "year", days: 365, price: 39.99 },
] as const;
export type PassPlanId = (typeof PASS_PLANS)[number]["id"];

/** Free tier limits */
export const FREE_REQUESTS_PER_TRIP = 1;
export const FREE_HIDDEN_SPOTS = 2;
export const FREE_EVENTS = 3;

export function hasPass(user: { passUntil: Date | null } | null | undefined, now = new Date()) {
  return !!user?.passUntil && user.passUntil > now;
}

/** Guarantee: if an Insider does not show up, the Explorer gets a free Weekend Pass. */
export const NO_SHOW_COMPENSATION_PLAN: PassPlanId = "weekend";

/** Partner discounts for City Pass holders. Partner names are placeholders until deals are signed. */
export const PARTNER_PERKS = [
  { id: "taxi", emoji: "🚕", discount: "-15%", code: "PASS-TAXI15" },
  { id: "car", emoji: "🚗", discount: "-10%", code: "PASS-CAR10" },
  { id: "stay", emoji: "🏨", discount: "-8%", code: "PASS-STAY8" },
  { id: "luggage", emoji: "🧳", discount: "1. dan / day 1", code: "PASS-BAG" },
  { id: "food", emoji: "☕", discount: "-10%", code: "PASS-EAT10" },
] as const;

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
