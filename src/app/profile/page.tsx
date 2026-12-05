import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { FoundingBadge, Languages, VerifiedBadge } from "@/components/ui";
import { ProfileForm } from "./profile-form";
import { Avatar } from "@/components/avatar";
import { addRole, switchMode } from "../actions/profile";
import { isDual, otherRole, type MeetRole } from "@/lib/roles";

export default async function ProfilePage() {
  const user = await requireUser();
  const { t } = await getT();
  const canMeet = user.role === "EXPLORER" || user.role === "INSIDER";
  const dual = isDual(user);

  return (
    <div className="mx-auto max-w-2xl space-y-12">
      <header className="appear flex flex-wrap items-center gap-6">
        <Avatar src={user.avatar} name={user.name} size={104} />
        <div className="flex-1 space-y-2">
          <h1 className="h1">{user.name}</h1>
          <div className="text-sm text-muted">
            {t(`common.roles.${user.role as "EXPLORER"}`)} · {user.city}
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
            <p className="font-display text-3xl font-bold tabular text-brand">{user.points}</p>
            <p className="text-sm text-muted">{t("common.nav.points")}</p>
          </div>
        )}
      </header>

      {canMeet && (
        /* One account, two roles: become the other one, or see that you already are both. */
        <section className="appear flex flex-wrap items-center justify-between gap-4 border-y border-line py-6">
          <div className="max-w-md space-y-1">
            <h2 className="h3">{t(dual ? "profile.dualTitle" : user.role === "EXPLORER" ? "profile.becomeInsiderTitle" : "profile.becomeExplorerTitle")}</h2>
            <p className="text-sm text-muted">{t(dual ? "profile.dualText" : user.role === "EXPLORER" ? "profile.becomeInsiderText" : "profile.becomeExplorerText")}</p>
          </div>
          <form action={dual ? switchMode : addRole}>
            <input type="hidden" name="to" value={otherRole(user.role as MeetRole)} />
            <button className="btn-secondary">
              {t(dual ? "profile.switchTo" : "profile.becomeCta", { role: t(`common.roles.${otherRole(user.role as MeetRole)}`) })}
            </button>
          </form>
        </section>
      )}

      <div className="appear">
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
      </div>

      <section className="appear space-y-4 border-t border-line pt-8">
        <h2 className="h2">{t("profile.links")}</h2>
        <div className="flex flex-wrap gap-2">
          {canMeet && <Link href="/quiz" className="btn-ghost">{t("profile.retake")}</Link>}
          {canMeet && user.profile && <Link href="/wrapped" className="btn-ghost">{t("profile.wrapped")}</Link>}
          <Link href="/verify" className="btn-ghost">{t("profile.verification")}</Link>
        </div>
      </section>

      <section className="appear space-y-2 border-t border-line pt-8 text-sm text-muted">
        <h2 className="h3 text-ink">{t("profile.dataTitle")}</h2>
        <p>{t("profile.dataPublic")}</p>
        <p>{t("profile.dataPrivate")}</p>
        <p>{t("profile.dataPartners")}</p>
        <p>{t("profile.dataNot")}</p>
      </section>
    </div>
  );
}
