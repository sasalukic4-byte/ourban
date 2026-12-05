"use client";

import Link from "next/link";
import { useState } from "react";
import { useT } from "@/i18n/client";
import { Avatar } from "@/components/avatar";
import { CLUB_STYLE, type TravelProfile } from "@/lib/matching";

/** Resolves a token such as "var(--brand-purple)" to its current value (canvas cannot read CSS variables). */
function tokenColor(value: string) {
  const m = /^var\((--[\w-]+)\)$/.exec(value);
  if (!m) return value;
  return getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() || value;
}

type Twin = { id: string; name: string; avatar: string; score: number; shared: string[] } | null;
type TourCard = { id: string; title: string; match: number | null; price: number };

/**
 * Wrapped-style full-screen cards after the quiz (concept doc, "Wrapped logika").
 * The share card contains only club, role and app name: no other people, no locations.
 */
export function WrappedCards({
  role,
  city,
  appName,
  profile,
  clubCount,
  twin,
  tours,
  home,
}: {
  role: "EXPLORER" | "INSIDER";
  city: string;
  appName: string;
  profile: TravelProfile;
  clubCount: number;
  twin: Twin;
  tours: TourCard[];
  home: string;
}) {
  const { t } = useT();
  const [i, setI] = useState(0);
  const style = CLUB_STYLE[profile.club];
  const clubName = t(`wrapped.club.${profile.club}.name`);
  const roleName = t(`wrapped.role.${profile.role}`);

  function downloadShareCard() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const onBrand = tokenColor("var(--on-brand)");
    ctx.fillStyle = tokenColor(style.bg);
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.fillStyle = onBrand;
    ctx.globalAlpha = 0.08;
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.arc(540 + Math.cos(k) * 380, 700 + Math.sin(k * 1.7) * 420, 260 - k * 30, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    ctx.fillStyle = onBrand;
    ctx.font = "260px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.fillText(style.emoji, 540, 760);
    ctx.font = "600 64px system-ui, sans-serif";
    ctx.fillText(t("wrapped.youAre"), 540, 980);
    ctx.font = "800 128px system-ui, sans-serif";
    ctx.fillText(clubName, 540, 1130);
    ctx.font = "600 72px system-ui, sans-serif";
    ctx.fillText(roleName, 540, 1240);
    ctx.font = "italic 48px system-ui, sans-serif";
    ctx.fillText(`“${t(`wrapped.club.${profile.club}.desc`)}”`, 540, 1360);
    ctx.font = "700 56px system-ui, sans-serif";
    ctx.fillText(`● ${appName}`, 540, 1780);
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${appName.toLowerCase()}-${profile.club}.png`;
    a.click();
  }

  const cards: React.ReactNode[] = [
    <div key="club" className="space-y-4 text-center">
      <div className="text-8xl">{style.emoji}</div>
      <p className="text-lg opacity-80">{t("wrapped.youAre")}</p>
      <h1 className="font-display text-5xl font-bold">{clubName}</h1>
      <p className="text-2xl font-semibold">· {roleName} ·</p>
      <p className="opacity-80">“{t(`wrapped.club.${profile.club}.desc`)}”</p>
      <p className="text-sm opacity-80">{t(`wrapped.roleDesc.${profile.role}`)}</p>
    </div>,
    <div key="top" className="w-full space-y-5">
      <h2 className="text-center text-3xl font-bold">{t("wrapped.topTitle")}</h2>
      {profile.top.map((x) => (
        <div key={x.d} className="space-y-1">
          <div className="flex justify-between text-lg font-semibold">
            <span>
              {t(`common.cat.${x.d}`)}
            </span>
            <span className="tabular">{x.pct}%</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-on-brand/20">
            <div className="h-full rounded-full bg-on-brand" style={{ width: `${x.pct}%` }} />
          </div>
        </div>
      ))}
      <p className="text-center text-xs opacity-80">{t("wrapped.why")}</p>
    </div>,
    <div key="count" className="space-y-4 text-center">
      <div className="tabular font-display text-8xl font-bold">{clubCount}</div>
      <p className="text-2xl font-semibold">{t(role === "EXPLORER" ? "wrapped.clubCountExplorer" : "wrapped.clubCountInsider", { n: clubCount, city })}</p>
      <p className="text-5xl">{style.emoji}</p>
    </div>,
  ];

  if (role === "EXPLORER") {
    cards.push(
      <div key="twin" className="w-full space-y-4 text-center">
        <h2 className="text-3xl font-bold">{t("wrapped.twinTitle", { city })}</h2>
        {twin ? (
          <>
            <Avatar src={twin.avatar} name={twin.name} size={112} className="mx-auto" />
            <p className="font-display text-4xl font-bold">
              {twin.name}, <span className="tabular">{twin.score}%</span>
            </p>
            {twin.shared.length > 0 && (
              <p className="opacity-90">
                {t("wrapped.shared")}: {twin.shared.map((d) => t(`common.cat.${d as "food"}`)).join(" · ")}
              </p>
            )}
            <Link href={`/insiders/${twin.id}`} className="btn bg-raised text-ink hover:opacity-90">
              {t("wrapped.sendRequest")} →
            </Link>
          </>
        ) : (
          <p className="opacity-90">{t("wrapped.twinNone")}</p>
        )}
      </div>,
      <div key="tours" className="w-full space-y-3">
        <h2 className="text-center text-3xl font-bold">{t("wrapped.toursTitle")}</h2>
        {tours.length === 0 && <p className="text-center opacity-80">{t("wrapped.toursNone")}</p>}
        {tours.map((tour) => (
          <Link key={tour.id} href={`/guided/${tour.id}`} className="flex min-h-11 items-center gap-3 rounded-md bg-on-brand/15 p-4 hover:bg-on-brand/25">
            <span className="tabular rounded-pill bg-lime px-2.5 py-1 text-sm font-bold text-on-lime">{tour.match}%</span>
            <span className="flex-1 font-semibold">{tour.title}</span>
            <span className="tabular text-sm opacity-80">{tour.price} €</span>
          </Link>
        ))}
      </div>,
    );
  }

  cards.push(
    <div key="share" className="space-y-4 text-center">
      <h2 className="text-2xl font-bold">{t("wrapped.shareTitle")}</h2>
      <div className="mx-auto flex aspect-[9/16] w-44 flex-col items-center justify-center gap-2 rounded-lg border-4 border-on-brand/70 bg-brand p-3">
        <span className="text-5xl">{style.emoji}</span>
        <span className="text-xs opacity-80">{t("wrapped.youAre")}</span>
        <span className="font-display text-xl font-bold">{clubName}</span>
        <span className="text-sm font-semibold">{roleName}</span>
        <span className="mt-6 text-xs font-bold">● {appName}</span>
      </div>
      <p className="text-sm opacity-80">{t("wrapped.shareHint")}</p>
      <button type="button" onClick={downloadShareCard} className="btn bg-raised text-ink hover:opacity-90">
        {t("wrapped.download")}
      </button>
    </div>,
  );

  const last = i === cards.length - 1;
  return (
    <div className="appear mx-auto max-w-md">
      <div className="flex min-h-[560px] flex-col rounded-lg bg-brand p-6 text-on-brand shadow-raised transition-colors">
        <div className="mb-6 flex gap-1">
          {cards.map((_, k) => (
            <div key={k} className={`h-1 flex-1 rounded-full ${k <= i ? "bg-on-brand" : "bg-on-brand/30"}`} />
          ))}
        </div>
        <div className="flex flex-1 items-center justify-center">{cards[i]}</div>
        <div className="mt-6 flex justify-between">
          <button type="button" onClick={() => setI(i - 1)} disabled={i === 0} className="btn bg-on-brand/15 text-on-brand hover:bg-on-brand/25">
            ← {t("wrapped.back")}
          </button>
          {last ? (
            <Link href={home} className="btn-accent">
              {t("wrapped.done")} →
            </Link>
          ) : (
            <button type="button" onClick={() => setI(i + 1)} className="btn-accent">
              {t("wrapped.next")} →
            </button>
          )}
        </div>
      </div>
      <p className="mt-3 text-center text-sm">
        <Link href="/quiz" className="text-muted underline">{t("wrapped.retake")}</Link>
      </p>
    </div>
  );
}
