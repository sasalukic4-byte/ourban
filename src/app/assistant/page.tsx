import { headers } from "next/headers";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { Notice } from "@/components/ui";
import { AssistantChat } from "./chat";

/** Screen the user came from: path only (no host, no query), used as context for the assistant. */
async function screenContext(): Promise<string | undefined> {
  const ref = (await headers()).get("referer");
  if (!ref) return undefined;
  try {
    const path = new URL(ref).pathname;
    return /^\/[a-z0-9\-/]*$/i.test(path) && path.length <= 60 && path !== "/assistant" ? path : undefined;
  } catch {
    return undefined;
  }
}

export default async function AssistantPage() {
  await requireUser();
  const { t } = await getT();
  const context = await screenContext();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="h1">💬 {t("assistant.title")}</h1>
        <p className="text-muted">{t("assistant.subtitle")}</p>
      </div>
      <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-900">🚨 {t("assistant.emergency")}</p>
      <AssistantChat context={context} />
      <Notice>🔒 {t("assistant.privacy")}</Notice>
    </div>
  );
}
