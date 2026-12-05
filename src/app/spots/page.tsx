import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { areasFor } from "@/lib/cities";
import { FREE_HIDDEN_SPOTS, hasPass } from "@/lib/pass";
import { getT } from "@/i18n/server";
import type { TKey } from "@/i18n/dictionaries";
import { CategoryChip, FoundingBadge } from "@/components/ui";
import { SchematicMap } from "@/components/schematic-map";
import { CityPicker } from "@/components/city-picker";
import { toggleSave } from "../actions/spots";
import { SpotForm } from "./spot-form";
import { contentLockedUntil } from "@/app/insider/content-lock";
import { formatDate } from "@/i18n/format";

const STATUS_CLS: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};

export default async function SpotsPage() {
  const user = await requireUser();
  const { t, lang } = await getT();
  const isExplorer = user.role === "EXPLORER";
  const all = await db.hiddenSpot.findMany({
    where: { city: user.city, status: "APPROVED" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: {
      author: { select: { id: true, name: true, avatar: true, foundingInsider: true } },
      _count: { select: { saves: true } },
      ...(isExplorer ? { saves: { where: { userId: user.id }, select: { id: true } } } : {}),
    },
  });
  // Free tier: the first FREE_HIDDEN_SPOTS spots; City Pass (and Insiders who build the map) see all.
  const unlocked = !isExplorer || hasPass(user);
  const visible = unlocked ? all : all.slice(0, FREE_HIDDEN_SPOTS);
  const lockedCount = all.length - visible.length;
  const mine = user.role === "INSIDER" ? await db.hiddenSpot.findMany({ where: { authorId: user.id }, orderBy: { createdAt: "desc" } }) : [];
  const lockedUntil = user.role === "INSIDER" ? await contentLockedUntil(user.id) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">{t("spots.title", { city: user.city })}</h1>
          <p className="text-muted">{t("spots.subtitle")}</p>
        </div>
        {isExplorer && <CityPicker current={user.city} />}
      </div>

      <SchematicMap
        city={user.city}
        height={300}
        points={visible.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, label: s.title, emoji: s.photo }))}
      />

      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-3 md:col-span-2">
          {all.length === 0 && <p className="card text-muted">{t("spots.empty")}</p>}
          {visible.map((s) => {
            const saved = "saves" in s && Array.isArray(s.saves) && s.saves.length > 0;
            return (
              <div key={s.id} className="card space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-2xl">{s.photo}</span>
                  <CategoryChip category={s.category} />
                  <span className="text-xs text-muted">📍 {s.area}</span>
                  <span className="ml-auto text-xs text-muted">{t("spots.saves", { n: s._count.saves })}</span>
                </div>
                <h2 className="font-semibold">{s.title}</h2>
                <p className="text-sm text-muted">{s.description}</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/insiders/${s.author.id}`} className="flex items-center gap-1.5 text-xs text-muted hover:underline">
                    {s.author.avatar} {t("spots.by", { name: s.author.name })}
                    {s.author.foundingInsider && <FoundingBadge short />}
                  </Link>
                  {isExplorer && (
                    <form action={toggleSave}>
                      <input type="hidden" name="spotId" value={s.id} />
                      <button className={saved ? "btn-ok py-1.5!" : "btn-ghost py-1.5!"}>{saved ? t("spots.unsave") : t("spots.save")}</button>
                    </form>
                  )}
                </div>
              </div>
            );
          })}
          {lockedCount > 0 && (
            <div className="card relative overflow-hidden border-dashed border-brand text-center">
              <div className="pointer-events-none space-y-2 opacity-30 blur-[2px]" aria-hidden>
                {all.slice(FREE_HIDDEN_SPOTS, FREE_HIDDEN_SPOTS + 2).map((s) => (
                  <div key={s.id} className="text-left">
                    <div className="font-semibold">{s.photo} ••••••••••••</div>
                    <div className="text-sm">•••••••• •••••• ••••••••••• ••••</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 space-y-2">
                <p className="font-semibold">🔒 {t("spots.lockedTitle", { n: lockedCount })}</p>
                <p className="text-sm text-muted">{t("spots.lockedHint")}</p>
                <Link href="/pass" className="btn-primary">{t("spots.unlock")}</Link>
              </div>
            </div>
          )}
        </div>

        {user.role === "INSIDER" && (
          <aside className="space-y-4">
            {lockedUntil ? (
              <p className="card border-red-200 bg-red-50 text-sm text-red-900">{t("spots.add.lockedNow", { date: formatDate(lockedUntil, lang) })}</p>
            ) : (
              <SpotForm city={user.city} areas={areasFor(user.city)} />
            )}
            <div className="card space-y-2">
              <h2 className="h2">{t("spots.mine.title")}</h2>
              {mine.length === 0 && <p className="text-sm text-muted">{t("spots.mine.empty")}</p>}
              {mine.map((s) => (
                <div key={s.id} className="space-y-1 border-b border-line pb-2 text-sm last:border-0">
                  <div className="flex items-center justify-between gap-2">
                    <span>{s.photo} {s.title}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_CLS[s.status] ?? ""}`}>{t(`spots.mine.status.${s.status}` as TKey)}</span>
                  </div>
                  {s.status === "REJECTED" && s.rejectReason && <p className="text-xs text-red-800">{t("spots.mine.reason", { r: s.rejectReason })}</p>}
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
