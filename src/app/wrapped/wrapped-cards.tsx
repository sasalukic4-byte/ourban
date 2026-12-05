"use client";

import Link from "next/link";
import { useState } from "react";
import { useT } from "@/i18n/client";
import { CLUB_STYLE, DIMENSION_EMOJI, type TravelProfile } from "@/lib/matching";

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
    ctx.fillStyle = style.bg;
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.arc(540 + Math.cos(k) * 380, 700 + Math.sin(k * 1.7) * 420, 260 - k * 30, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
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
      <h1 className="text-5xl font-extrabold">{clubName}</h1>
      <p className="text-2xl font-semibold">· {roleName} ·</p>
      <p className="opacity-80">“{t(`wrapped.club.${profile.club}.desc`)}”</p>
      <p className="text-sm opacity-70">{t(`wrapped.roleDesc.${profile.role}`)}</p>
    </div>,
    <div key="top" className="w-full space-y-5">
      <h2 className="text-center text-3xl font-bold">{t("wrapped.topTitle")}</h2>
      {profile.top.map((x) => (
        <div key={x.d} className="space-y-1">
          <div className="flex justify-between text-lg font-semibold">
            <span>
              {DIMENSION_EMOJI[x.d]} {t(`common.cat.${x.d}`)}
            </span>
            <span>{x.pct}%</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-white" style={{ width: `${x.pct}%` }} />
          </div>
        </div>
      ))}
      <p className="text-center text-xs opacity-70">{t("wrapped.why")}</p>
    </div>,
    <div key="count" className="space-y-4 text-center">
      <div className="text-8xl font-extrabold">{clubCount}</div>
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
            <div className="text-7xl">{twin.avatar}</div>
            <p className="text-4xl font-extrabold">
              {twin.name}, {twin.score}%
            </p>
            {twin.shared.length > 0 && (
              <p className="opacity-90">
                {t("wrapped.shared")}: {twin.shared.map((d) => t(`common.cat.${d as "food"}`)).join(" · ")}
              </p>
            )}
            <Link href={`/insiders/${twin.id}`} className="btn inline-flex bg-white text-ink hover:bg-cream">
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
          <Link key={tour.id} href={`/guided/${tour.id}`} className="flex items-center gap-3 rounded-2xl bg-white/15 p-4 hover:bg-white/25">
            <span className="rounded-full bg-white px-2.5 py-1 text-sm font-bold text-ink">{tour.match}%</span>
            <span className="flex-1 font-semibold">{tour.title}</span>
            <span className="text-sm opacity-80">{tour.price} €</span>
          </Link>
        ))}
      </div>,
    );
  }

  cards.push(
    <div key="share" className="space-y-4 text-center">
      <h2 className="text-2xl font-bold">{t("wrapped.shareTitle")}</h2>
      <div className="mx-auto flex aspect-[9/16] w-44 flex-col items-center justify-center gap-2 rounded-2xl border-4 border-white/70 p-3 shadow-xl" style={{ background: style.bg }}>
        <span className="text-5xl">{style.emoji}</span>
        <span className="text-xs opacity-80">{t("wrapped.youAre")}</span>
        <span className="text-xl font-extrabold">{clubName}</span>
        <span className="text-sm font-semibold">{roleName}</span>
        <span className="mt-6 text-xs font-bold">● {appName}</span>
      </div>
      <p className="text-sm opacity-80">{t("wrapped.shareHint")}</p>
      <button type="button" onClick={downloadShareCard} className="btn bg-white text-ink hover:bg-cream">
        ⬇ {t("wrapped.download")}
      </button>
    </div>,
  );

  const last = i === cards.length - 1;
  return (
    <div className="mx-auto max-w-md">
      <div className="flex min-h-[560px] flex-col rounded-3xl p-6 text-white shadow-xl transition-colors" style={{ background: style.bg }}>
        <div className="mb-6 flex gap-1">
          {cards.map((_, k) => (
            <div key={k} className={`h-1 flex-1 rounded-full ${k <= i ? "bg-white" : "bg-white/30"}`} />
          ))}
        </div>
        <div className="flex flex-1 items-center justify-center">{cards[i]}</div>
        <div className="mt-6 flex justify-between">
          <button type="button" onClick={() => setI(i - 1)} disabled={i === 0} className="btn bg-white/15 text-white hover:bg-white/25">
            ← {t("wrapped.back")}
          </button>
          {last ? (
            <Link href={home} className="btn bg-white text-ink hover:bg-cream">
              {t("wrapped.done")} →
            </Link>
          ) : (
            <button type="button" onClick={() => setI(i + 1)} className="btn bg-white text-ink hover:bg-cream">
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
