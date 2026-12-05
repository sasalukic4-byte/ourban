import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth";
import type { T } from "@/i18n/server";
import type { listingQuality } from "@/lib/catalog";

export async function agencyOf(user: CurrentUser) {
  return db.agency.findUnique({ where: { ownerId: user.id } });
}

/** "72% · dodaj još 3 fotografije, dodaj engleski opis" */
export function qualityText(t: T, q: ReturnType<typeof listingQuality>) {
  const tips = q.tips.map((tip) => t(`pro.tips.${tip.tip}`, { n: tip.n ?? 0 }));
  return tips.length ? `${q.pct}% · ${tips.slice(0, 3).join(", ")}` : `${q.pct}%`;
}

export function LicenseBanner({ t, status, license }: { t: T; status: string; license: string }) {
  if (status === "APPROVED") {
    return <div className="rounded-2xl border border-green-200 bg-green-50 p-3 text-sm font-medium text-ok">{t("pro.statusApproved", { license })}</div>;
  }
  return (
    <div className={`rounded-2xl border p-3 text-sm ${status === "REJECTED" ? "border-red-200 bg-red-50 text-red-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
      {t(status === "REJECTED" ? "pro.statusRejected" : "pro.statusPending", { license })}
    </div>
  );
}
