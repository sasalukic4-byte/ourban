import { redirect } from "next/navigation";
import { requireUser, homeFor } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseProfile, travelProfile } from "@/lib/matching";
import { rankInsiders } from "@/lib/golocal";
import { catalog } from "@/lib/guided";
import { NAMES } from "@/i18n/names";
import { getT } from "@/i18n/server";
import { WrappedCards } from "./wrapped-cards";

export default async function WrappedPage() {
  const user = await requireUser("EXPLORER", "INSIDER");
  const profile = parseProfile(user.profile);
  if (!profile) redirect("/quiz");
  const { lang } = await getT();
  const tp = travelProfile(profile);

  // Card 3: how many people of the other role in this city share the club
  const others = await db.user.findMany({
    where: { city: user.city, role: user.role === "EXPLORER" ? "INSIDER" : "EXPLORER", profile: { not: null }, ...(user.role === "EXPLORER" ? { verificationLevel: { gte: 2 } } : {}) },
    select: { profile: true },
  });
  const clubCount = others.filter((o) => {
    const p = parseProfile(o.profile);
    return p && travelProfile(p).club === tp.club;
  }).length;

  // Cards 4-5 for Explorers: twin (only Insiders who allowed being suggested) and tours for you
  let twin: { id: string; name: string; avatar: string; score: number; shared: string[] } | null = null;
  let tours: { id: string; title: string; match: number | null; price: number }[] = [];
  if (user.role === "EXPLORER") {
    const ranked = await rankInsiders(user, { twinOnly: true });
    const best = ranked[0];
    if (best) twin = { id: best.insider.id, name: best.insider.name, avatar: best.insider.avatar, score: best.match.score, shared: best.match.topShared };
    const list = await catalog(user.city, user.profile, { sort: "recommended" });
    tours = list
      .filter((t) => t.match !== null)
      .sort((a, b) => (b.match ?? 0) - (a.match ?? 0))
      .slice(0, 3)
      .map((t) => ({ id: t.id, title: t.title, match: t.match, price: t.price }));
  }

  return (
    <WrappedCards
      role={user.role as "EXPLORER" | "INSIDER"}
      city={user.city}
      appName={NAMES[lang].app}
      profile={tp}
      clubCount={clubCount}
      twin={twin}
      tours={tours}
      home={homeFor(user.role)}
    />
  );
}
