"use client";

import { useActionState } from "react";
import { redeemVoucher } from "../../actions/insider";
import { useT } from "@/i18n/client";
import { FormError, FormOk } from "@/components/form-message";

export function RedeemButton({ voucherId, missing }: { voucherId: string; missing: number }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(redeemVoucher, undefined);
  if (missing > 0) return <span className="text-xs text-muted">{t("insider.points.notEnough", { n: missing })}</span>;
  return (
    <form action={action} className="space-y-1 text-right">
      <input type="hidden" name="voucherId" value={voucherId} />
      <button className="btn-secondary" disabled={pending}>
        {pending ? t("insider.points.redeeming") : t("insider.points.redeem")}
      </button>
      {state?.error && <FormError>{state.error}</FormError>}
      {state?.ok && <FormOk>{t("insider.points.redeemOk")}</FormOk>}
    </form>
  );
}
