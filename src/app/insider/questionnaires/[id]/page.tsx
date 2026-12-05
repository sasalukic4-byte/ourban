import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getQuestionnaire } from "@/lib/questionnaires";
import { getT } from "@/i18n/server";
import { QuestionnaireForm } from "./questionnaire-form";

export default async function QuestionnairePage({ params }: PageProps<"/insider/questionnaires/[id]">) {
  await requireUser("INSIDER");
  const { id } = await params;
  const q = getQuestionnaire(id);
  if (!q) notFound();
  const { t, lang } = await getT();
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link href="/insider/questionnaires" className="text-sm text-muted underline">{t("insider.q.back")}</Link>
      <div>
        <h1 className="h1">{q.emoji} {q.title[lang]}</h1>
        <p className="text-muted">{q.description[lang]}</p>
      </div>
      <QuestionnaireForm questionnaire={q} />
    </div>
  );
}
