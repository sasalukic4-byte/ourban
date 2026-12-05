import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth";
import type { T } from "@/i18n/server";
import type { listingQuality } from "@/lib/catalog";
import { Notice } from "@/components/ui";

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
    return (
      <Notice tone="ok">
        <span className="font-semibold">{t("pro.statusApproved", { license })}</span>
      </Notice>
    );
  }
  return <Notice tone={status === "REJECTED" ? "danger" : "warn"}>{t(status === "REJECTED" ? "pro.statusRejected" : "pro.statusPending", { license })}</Notice>;
}
