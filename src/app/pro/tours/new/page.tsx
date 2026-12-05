import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { TourForm } from "../../tour-form";
import { agencyOf, LicenseBanner } from "../../shared";

export default async function NewTourPage() {
  const user = await requireUser("PRO_GUIDE");
  const { t } = await getT();
  const agency = await agencyOf(user);
  if (!agency) return <p className="appear text-muted">{t("pro.noAgency")}</p>;
  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <header className="appear space-y-3">
        <Link href="/pro" className="inline-flex min-h-11 items-center text-sm text-muted underline">{t("common.back")}</Link>
        <h1 className="h1">{t("pro.form.titleNew")}</h1>
        <LicenseBanner t={t} status={agency.status} license={agency.licenseNo} />
      </header>
      <TourForm
        initial={{
          title: "",
          description: "",
          descriptionEn: "",
          category: "history",
          tags: "{}",
          durationMinutes: 120,
          price: 20,
          maxGroup: 10,
          languages: "sr,en",
          photos: "",
          active: true,
        }}
      />
    </div>
  );
}
