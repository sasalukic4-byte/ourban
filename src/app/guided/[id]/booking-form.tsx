"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useT } from "@/i18n/client";
import { formatEur } from "@/i18n/format";
import { bookingQuote } from "@/lib/pass";
import { bookTour } from "../../actions/guided";
import { FormError } from "@/components/form-message";

type Slot = { id: string; label: string; free: number };

export function BookingForm({
  tourId,
  price,
  maxGroup,
  withPass,
  refId,
  slots,
}: {
  tourId: string;
  price: number;
  maxGroup: number;
  withPass: boolean;
  refId?: string;
  slots: Slot[];
}) {
  const { t } = useT();
  const [state, action, pending] = useActionState(bookTour, undefined);
  const [slotId, setSlotId] = useState(slots[0]?.id ?? "");
  const [group, setGroup] = useState(1);
  const slot = slots.find((s) => s.id === slotId);
  const maxSeats = Math.max(1, Math.min(maxGroup, slot?.free ?? 1));
  const size = Math.min(group, maxSeats);
  const q = bookingQuote(price, size, 0, withPass);

  if (slots.length === 0) {
    return <p className="border-t border-line pt-8 text-sm text-muted">{t("guided.booking.noSlots")}</p>;
  }

  return (
    <form action={action} className="space-y-4 border-t border-line pt-8">
      <h2 className="h2">{t("guided.booking.title")}</h2>
      <input type="hidden" name="tourId" value={tourId} />
      {refId && <input type="hidden" name="ref" value={refId} />}
      <div>
        <label className="label" htmlFor="slotId">{t("guided.booking.slot")}</label>
        <select id="slotId" name="slotId" value={slotId} onChange={(e) => setSlotId(e.target.value)} className="input">
          {slots.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label} · {t("guided.detail.seatsFree", { n: s.free })}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="groupSize">{t("guided.booking.group")}</label>
        <input
          id="groupSize"
          name="groupSize"
          type="number"
          min={1}
          max={maxSeats}
          value={size}
          onChange={(e) => setGroup(Math.max(1, Number(e.target.value) || 1))}
          className="input"
        />
      </div>
      <div className="space-y-1 border-t border-line pt-3 text-sm">
        <div className="flex justify-between">
          <span className="text-muted">{t("guided.booking.gross", { n: size, price: formatEur(price) })}</span>
          <span className="tabular">{formatEur(q.gross)}</span>
        </div>
        {q.discount > 0 && (
          <div className="flex justify-between font-semibold text-ink">
            <span>{t("guided.booking.discount")}</span>
            <span className="tabular">−{formatEur(q.discount)}</span>
          </div>
        )}
        <div className="flex justify-between text-base font-bold">
          <span>{t("guided.booking.total")}</span>
          <span className="tabular">{formatEur(q.total)}</span>
        </div>
      </div>
      {!withPass && (
        <Link href="/pass" className="block text-xs text-brand underline">
          {t("guided.booking.passUpsell")}
        </Link>
      )}
      {state?.error && <FormError>{state.error}</FormError>}
      <button className="btn-primary w-full" disabled={pending}>
        {t("guided.booking.pay")} · <span className="tabular">{formatEur(q.total)}</span>
      </button>
      <p className="text-xs text-muted">{t("guided.booking.stripeNote")}</p>
    </form>
  );
}
