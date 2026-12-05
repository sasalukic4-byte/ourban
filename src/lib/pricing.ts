/**
 * Business rules in one place, so the product and the business model match.
 * The tourist pays the listed price; the platform keeps a commission from it.
 */
export const PLATFORM_COMMISSION = 0.15;

/** Points a local earns, redeemable with partner businesses. */
export const POINTS = {
  completedTour: 50,
  fiveStarReview: 20,
  localTip: 15,
} as const;

export function quote(pricePerPerson: number, groupSize: number) {
  const total = pricePerPerson * groupSize;
  const fee = Math.round(total * PLATFORM_COMMISSION);
  return { total, fee, hostEarns: total - fee };
}

export function formatEur(n: number) {
  return `${n} €`;
}
