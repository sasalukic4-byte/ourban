"use client";

import { useActionState } from "react";
import { redeemVoucher } from "../../actions/insider";
import { useT } from "@/i18n/client";

export function RedeemButton({ voucherId, missing }: { voucherId: string; missing: number }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(redeemVoucher, undefined);
  if (missing > 0) return <span className="text-xs text-muted">{t("insider.points.notEnough", { n: missing })}</span>;
  return (
    <form action={action} className="space-y-1 text-right">
      <input type="hidden" name="voucherId" value={voucherId} />
      <button className="btn-primary py-1.5!" disabled={pending}>
        {pending ? t("insider.points.redeeming") : t("insider.points.redeem")}
      </button>
      {state?.error && <p className="text-xs text-red-700">{state.error}</p>}
      {state?.ok && <p className="text-xs text-ok">{t("insider.points.redeemOk")}</p>}
    </form>
  );
}
