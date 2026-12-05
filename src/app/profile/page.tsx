import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { FoundingBadge, Languages, VerifiedBadge } from "@/components/ui";
import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const user = await requireUser();
  const { t } = await getT();
  const canMeet = user.role === "EXPLORER" || user.role === "INSIDER";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="card flex flex-wrap items-center gap-4">
        <span className="text-5xl">{user.avatar}</span>
        <div className="flex-1 space-y-1">
          <h1 className="h2">{user.name}</h1>
          <div className="text-sm text-muted">
            {t(`common.roles.${user.role as "EXPLORER"}`)} · 📍 {user.city}
            {user.neighborhood ? `, ${user.neighborhood}` : ""} · {user.email}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <VerifiedBadge level={user.verificationLevel} path={user.verificationPath} at={user.verifiedAt} />
            {user.foundingInsider && <FoundingBadge short />}
            <Languages value={user.languages} />
          </div>
        </div>
        {user.role === "INSIDER" && (
          <div className="text-right">
            <div className="text-xs text-muted">{t("common.nav.points")}</div>
            <div className="text-2xl font-bold text-brand">{user.points}</div>
          </div>
        )}
      </div>

      <ProfileForm
        role={user.role}
        values={{
          bio: user.bio,
          phone: user.phone ?? "",
          trustedContact: user.trustedContact ?? "",
          gender: user.gender ?? "",
          videoIntroUrl: user.videoIntroUrl ?? "",
          dataConsent: user.dataConsent,
          acceptsNewExplorers: user.acceptsNewExplorers,
          allowTwinSuggestion: user.allowTwinSuggestion,
          acceptsDocOnly: user.acceptsDocOnly,
          freeThisWeekend: user.freeThisWeekend,
          linkedProfile: user.linkedProfile,
        }}
      />

      <div className="card space-y-2">
        <h2 className="font-semibold">{t("profile.links")}</h2>
        <div className="flex flex-wrap gap-2">
          {canMeet && <Link href="/quiz" className="btn-ghost">{t("profile.retake")}</Link>}
          {canMeet && user.profile && <Link href="/wrapped" className="btn-ghost">{t("profile.wrapped")}</Link>}
          <Link href="/verify" className="btn-ghost">{t("profile.verification")}</Link>
        </div>
      </div>

      <div className="card space-y-1 text-xs text-muted">
        <p className="font-semibold text-ink">{t("profile.dataTitle")}</p>
        <p>{t("profile.dataPublic")}</p>
        <p>{t("profile.dataPrivate")}</p>
        <p>{t("profile.dataPartners")}</p>
        <p>{t("profile.dataNot")}</p>
      </div>
    </div>
  );
}
