import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { areasFor } from "@/lib/cities";
import { FREE_HIDDEN_SPOTS, hasPass } from "@/lib/pass";
import { getT } from "@/i18n/server";
import type { TKey } from "@/i18n/dictionaries";
import { CategoryChip, FoundingBadge, Notice, StatusIcon } from "@/components/ui";
import { SchematicMap } from "@/components/schematic-map";
import { CityPicker } from "@/components/city-picker";
import { Avatar } from "@/components/avatar";
import { toggleSave } from "../actions/spots";
import { SpotForm } from "./spot-form";
import { contentLockedUntil } from "@/app/insider/content-lock";
import { formatDate } from "@/i18n/format";

const STATUS_STYLE: Record<string, { cls: string; icon: "clock" | "check" | "x" }> = {
  PENDING: { cls: "bg-warning", icon: "clock" },
  APPROVED: { cls: "bg-success", icon: "check" },
  REJECTED: { cls: "bg-error", icon: "x" },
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
    <div className="space-y-12">
      <header className="appear flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="h1">{t("spots.title", { city: user.city })}</h1>
          <p className="text-muted">{t("spots.subtitle")}</p>
        </div>
        {isExplorer && <CityPicker current={user.city} />}
      </header>

      <div className="appear">
      <SchematicMap
        city={user.city}
        height={300}
        points={visible.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, label: s.title, emoji: s.photo }))}
      />
      </div>

      <div className="appear grid gap-10 md:grid-cols-3">
        <div className="md:col-span-2">
          {all.length === 0 && <p className="text-muted">{t("spots.empty")}</p>}
          <ul className="divide-y divide-line">
          {visible.map((s) => {
            const saved = "saves" in s && Array.isArray(s.saves) && s.saves.length > 0;
            return (
              <li key={s.id} className="flex gap-4 py-6 first:pt-0">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-3xl" aria-hidden>{s.photo}</span>
                <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryChip category={s.category} />
                  <span className="text-xs text-muted">{s.area}</span>
                  <span className="ml-auto text-xs text-muted">{t("spots.saves", { n: s._count.saves })}</span>
                </div>
                <h2 className="h3">{s.title}</h2>
                <p className="text-sm text-muted">{s.description}</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/insiders/${s.author.id}`} className="flex min-h-11 items-center gap-2 text-sm text-muted hover:underline">
                    <Avatar src={s.author.avatar} name={s.author.name} size={28} />
                    {t("spots.by", { name: s.author.name })}
                    {s.author.foundingInsider && <FoundingBadge short />}
                  </Link>
                  {isExplorer && (
                    <form action={toggleSave}>
                      <input type="hidden" name="spotId" value={s.id} />
                      <button className={saved ? "btn-secondary" : "btn-ghost"} aria-pressed={saved}>{saved ? t("spots.unsave") : t("spots.save")}</button>
                    </form>
                  )}
                </div>
                </div>
              </li>
            );
          })}
          </ul>
          {lockedCount > 0 && (
            <div className="relative overflow-hidden border-t border-line pt-8 text-center">
              <div className="pointer-events-none space-y-2 opacity-30 blur-[2px]" aria-hidden>
                {all.slice(FREE_HIDDEN_SPOTS, FREE_HIDDEN_SPOTS + 2).map((s) => (
                  <div key={s.id} className="text-left">
                    <div className="font-semibold">{s.photo} ••••••••••••</div>
                    <div className="text-sm">•••••••• •••••• ••••••••••• ••••</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-3">
                <p className="h3">🔒 {t("spots.lockedTitle", { n: lockedCount })}</p>
                <p className="text-sm text-muted">{t("spots.lockedHint")}</p>
                <Link href="/pass" className="btn-primary">{t("spots.unlock")}</Link>
              </div>
            </div>
          )}
        </div>

        {user.role === "INSIDER" && (
          <aside className="space-y-10">
            {lockedUntil ? (
              <Notice tone="danger">{t("spots.add.lockedNow", { date: formatDate(lockedUntil, lang) })}</Notice>
            ) : (
              <SpotForm city={user.city} areas={areasFor(user.city)} />
            )}
            <section className="space-y-3 border-t border-line pt-8">
              <h2 className="h2">{t("spots.mine.title")}</h2>
              {mine.length === 0 && <p className="text-sm text-muted">{t("spots.mine.empty")}</p>}
              {mine.map((s) => (
                <div key={s.id} className="space-y-1 border-b border-line py-3 text-sm last:border-0">
                  <div className="flex items-center justify-between gap-2">
                    <span>{s.photo} {s.title}</span>
                    <span className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap text-white ${STATUS_STYLE[s.status]?.cls ?? "bg-warning"}`}>
                      <StatusIcon name={STATUS_STYLE[s.status]?.icon ?? "clock"} size={13} />
                      {t(`spots.mine.status.${s.status}` as TKey)}
                    </span>
                  </div>
                  {s.status === "REJECTED" && s.rejectReason && <p className="text-xs text-ink">{t("spots.mine.reason", { r: s.rejectReason })}</p>}
                </div>
              ))}
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}
