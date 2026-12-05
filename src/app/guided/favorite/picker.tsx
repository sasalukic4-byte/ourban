"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useT } from "@/i18n/client";
import { Notice, StatusIcon } from "@/components/ui";
import { FAVORITE_MAX, FAVORITE_MIN } from "@/lib/favorite";
import { pickPersonalFavorite } from "../../actions/favorite";

/** City Pass: pick 3-5 saved tours and get one "Lični favorit". */
export function FavoritePicker({ tours }: { tours: { id: string; title: string }[] }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(pickPersonalFavorite, undefined);
  const [picked, setPicked] = useState<string[]>(() => tours.slice(0, FAVORITE_MAX).map((x) => x.id));
  const okCount = picked.length >= FAVORITE_MIN && picked.length <= FAVORITE_MAX;

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  return (
    <div className="appear space-y-8 border-t border-line pt-8">
      <form action={action} className="space-y-4">
        <h2 className="h2">{t("guided.favorite.pick")}</h2>
        <ul className="space-y-1">
          {tours.map((x) => (
            <li key={x.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" name="ids" value={x.id} checked={picked.includes(x.id)} onChange={() => toggle(x.id)} />
                {x.title}
              </label>
            </li>
          ))}
        </ul>
        <button className="btn-primary" disabled={pending || !okCount}>
          {pending ? t("guided.favorite.running") : t("guided.favorite.run")}
        </button>
        {!okCount && <p className="text-xs text-muted">{t("guided.favorite.errCount")}</p>}
        <p className="text-xs text-muted">{t("guided.favorite.privacy")}</p>
      </form>

      {state && !state.ok && <Notice tone="danger">{state.error}</Notice>}
      {state?.ok && (
        <div className="appear space-y-3 border-t border-line pt-8">
          <h2 className="h2">
            {t("guided.favorite.resultTitle")}{" "}
            <Link href={`/guided/${state.tourId}`} className="underline">{state.title}</Link>
          </h2>
          <p className="text-sm">{state.reason}</p>
          {state.warnings.length > 0 && (
            <div>
              <div className="text-sm font-semibold">{t("guided.favorite.warningsTitle")}</div>
              <ul className="list-disc pl-5 text-sm text-muted">
                {state.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
          {state.ranking.length > 0 && (
            <div className="text-sm">
              <span className="text-muted">{t("guided.favorite.ranking")}: </span>
              {state.ranking.map((r, i) => (
                <span key={r.id}>
                  {i > 0 && " · "}
                  <Link href={`/guided/${r.id}`} className="hover:underline">{i + 2}. {r.title}</Link>
                </span>
              ))}
            </div>
          )}
          {state.noProfile && (
            <p className="flex items-center gap-1.5 text-xs text-ink">
              <span className="flex h-5 w-5 items-center justify-center rounded-pill bg-warning text-white">
                <StatusIcon name="alert" size={12} />
              </span>
              {t("guided.favorite.noProfile")}
            </p>
          )}
          <p className="text-xs text-muted">{t("guided.favorite.viaAi")}</p>
        </div>
      )}
    </div>
  );
}
