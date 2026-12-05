"use client";

import { useActionState } from "react";
import { useT } from "@/i18n/client";
import { addSlot } from "../../../actions/pro";
import { FormError } from "@/components/form-message";

export function SlotForm({ tourId, defaultCapacity }: { tourId: string; defaultCapacity: number }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(addSlot, undefined);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2 border-t border-line pt-3">
      <input type="hidden" name="tourId" value={tourId} />
      <div>
        <label className="label" htmlFor="startsAt">{t("pro.slots.when")}</label>
        <input id="startsAt" name="startsAt" type="datetime-local" required className="input" />
      </div>
      <div className="w-24">
        <label className="label" htmlFor="capacity">{t("pro.slots.capacity")}</label>
        <input id="capacity" name="capacity" type="number" min={1} defaultValue={defaultCapacity} className="input" />
      </div>
      <button className="btn-ghost" disabled={pending}>+ {t("pro.slots.add")}</button>
      {state?.error && <FormError className="w-full">{state.error}</FormError>}
    </form>
  );
}
