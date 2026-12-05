"use client";

import { useActionState } from "react";
import { redeemVoucher } from "../actions/host";

export function RedeemButton({ voucherId, disabled, missing }: { voucherId: string; disabled: boolean; missing: number }) {
  const [state, action, pending] = useActionState(redeemVoucher, undefined);
  if (disabled) return <span className="text-xs text-muted">fali još {missing}</span>;
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="voucherId" value={voucherId} />
      {state?.error && <span className="text-xs text-red-700">{state.error}</span>}
      <button className="btn-primary py-1.5!" disabled={pending}>{pending ? "…" : "Uzmi vaučer"}</button>
    </form>
  );
}
