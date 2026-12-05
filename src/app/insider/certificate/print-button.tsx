"use client";

import { useT } from "@/i18n/client";

export function PrintButton() {
  const { t } = useT();
  return (
    <button onClick={() => window.print()} className="btn-primary print:hidden">
      🖨️ {t("insider.cert.print")}
    </button>
  );
}
