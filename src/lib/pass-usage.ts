import "server-only";
import { db } from "./db";

/** Was the pass used since it was bought? A Go Local request or a discounted Guided booking counts as use. */
export async function passUsedSince(userId: string, since: Date) {
  const [requests, bookings] = await Promise.all([
    db.meetup.count({ where: { explorerId: userId, createdAt: { gte: since } } }),
    db.booking.count({ where: { explorerId: userId, createdAt: { gte: since }, discount: { gt: 0 } } }),
  ]);
  return requests + bookings > 0;
}
