/**
 * Adds the extra demo Ourbanites and hidden spots (prisma/demo-extra.ts) and Guided tours (prisma/demo-tours.ts)
 * to the existing database.
 * Never wipes or changes existing rows; safe to run more than once.
 * Run with: npm run db:extra
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { addExtraDemo } from "./demo-extra";
import { addExtraTours } from "./demo-tours";
import { CITIES } from "../src/lib/cities";

const db = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("demo1234", 10);
  const added = await addExtraDemo(db, passwordHash);
  console.log("Added:", added, await addExtraTours(db, passwordHash));
  const rows = [];
  for (const city of CITIES) {
    const ourbanites = await db.user.count({
      where: {
        role: "INSIDER", city, verificationLevel: { gte: 2 }, availability: { not: null },
        OR: [{ suspendedUntil: null }, { suspendedUntil: { lt: new Date() } }],
      },
    });
    const spots = await db.hiddenSpot.count({ where: { city, status: "APPROVED" } });
    const tours = await db.tour.count({ where: { city, active: true, agency: { status: "APPROVED" } } });
    rows.push({ city, ourbanites, spots, tours });
  }
  console.table(rows);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
