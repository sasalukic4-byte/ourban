import Link from "next/link";
import { requireUser, nextStepFor } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { Notice, VerifiedBadge } from "@/components/ui";
import { formatDate } from "@/i18n/format";
import type { TKey } from "@/i18n/dictionaries";
import { withdrawIdentity } from "../actions/profile";
import { PhoneForm, IdentityForm } from "./forms";
import { FormOk } from "@/components/form-message";

function safeNext(v: string | string[] | undefined) {
  return typeof v === "string" && v.startsWith("/") && !v.startsWith("//") ? v : "";
}

export default async function VerifyPage({ searchParams }: PageProps<"/verify">) {
  const user = await requireUser();
  const { t, lang } = await getT();
  const next = safeNext((await searchParams).next);
  const level = user.verificationLevel;

  return (
    <div className="mx-auto max-w-2xl space-y-12">
      <header className="appear space-y-2">
        <h1 className="h1">{t("verify.title")}</h1>
        <p className="text-muted">{t("verify.subtitle")}</p>
      </header>

      <section className="appear space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-semibold">{t("verify.current")}</span>
          <VerifiedBadge level={level} path={user.verificationPath} at={user.verifiedAt} />
        </div>
        <ol className="space-y-1 text-sm">
          {(["l1", "l2", "l3"] as const).map((k, i) => (
            <li key={k}>
              {level >= i + 1 ? (
                <FormOk>
                  <span>
                    <b>{i + 1}.</b> {t(`verify.${k}`)}
                  </span>
                </FormOk>
              ) : (
                <span className="text-muted">
                  ○ <b>{i + 1}.</b> {t(`verify.${k}`)}
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      {level < 1 && <PhoneForm defaultPhone={user.phone ?? ""} />}

      {level >= 1 && level < 2 && (user.role === "EXPLORER" || user.role === "INSIDER") && <IdentityForm next={next} />}

      {level >= 2 && user.role !== "PRO_GUIDE" && (
        <section className="appear space-y-3 border-t border-line pt-8">
          <Notice tone="ok">{t("verify.done")}</Notice>
          {user.verificationPath && user.verifiedAt && (
            <p className="text-xs text-muted">
              {t("verify.storedNow", {
                path: t(`verify.pathName_${user.verificationPath}` as TKey),
                date: formatDate(user.verifiedAt, lang),
                id: user.verificationCheckId ?? "-",
                country: user.docCountry ? ` · ${user.docCountry}` : "",
              })}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Link href={next || nextStepFor(user)} className="btn-primary">{t("verify.continue")} →</Link>
            <form action={withdrawIdentity}>
              <button className="btn-ghost">{t("verify.withdraw")}</button>
            </form>
          </div>
        </section>
      )}

      {user.role === "PRO_GUIDE" && level >= 1 && (
        <section className="appear space-y-3 border-t border-line pt-8">
          <h2 className="h2">{t("verify.proTitle")}</h2>
          <p className="text-sm text-muted">{t("verify.proText")}</p>
          <Link href="/pro" className="btn-primary">{t("verify.continue")} →</Link>
        </section>
      )}
    </div>
  );
}
