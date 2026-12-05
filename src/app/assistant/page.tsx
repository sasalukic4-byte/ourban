import { headers } from "next/headers";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { AssistantChat } from "./chat";
import { Notice } from "@/components/ui";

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
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="appear space-y-3">
        <h1 className="h1">{t("assistant.title")}</h1>
        <p className="text-muted">{t("assistant.subtitle")}</p>
        <Notice tone="danger">
          <p className="font-semibold">{t("assistant.emergency")}</p>
        </Notice>
      </header>
      <AssistantChat context={context} />
      <p className="text-xs text-muted">{t("assistant.privacy")}</p>
    </div>
  );
}
