"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser, homeFor, nextStepFor, requireUser } from "@/lib/auth";
import { citySwap, hasRole, isMeetRole } from "@/lib/roles";
import { isCity } from "@/lib/cities";
import { isLang } from "@/i18n/names";
import { getT, LANG_COOKIE } from "@/i18n/server";
import { maskContactInfo } from "@/lib/privacy";
import { DEMO_SMS_CODE } from "@/lib/rules";
import type { FormState } from "./auth";

/** Language switch: cookie for everyone, also stored on the account when signed in. */
export async function setLanguage(formData: FormData) {
  const lang = formData.get("lang");
  if (!isLang(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const user = await getCurrentUser();
  if (user) await db.user.update({ where: { id: user.id }, data: { lang } });
  revalidatePath("/", "layout");
}

/** Light (default) or dark theme, kept in a cookie; the layout puts it on <html data-theme>. */
export async function setTheme(formData: FormData) {
  const theme = formData.get("theme") === "dark" ? "dark" : "light";
  (await cookies()).set("theme", theme, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

/** Explorer picks the city they are travelling to. */
export async function setDestination(formData: FormData) {
  const user = await requireUser("EXPLORER");
  const city = formData.get("city");
  if (!isCity(city)) return;
  await db.user.update({ where: { id: user.id }, data: { city } });
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Verification levels (concept doc, trust rule 1)
// Level 1: email + phone via SMS code (simulated: the code is shown on screen in the demo)
// Level 2: identity document + selfie via a KYC provider (simulated); submitting the form is the consent (recorded as identityConsentAt)
// Level 3: Pro Guide license, approved manually by an admin
// ---------------------------------------------------------------------------

const PhoneSchema = z.object({ phone: z.string().trim().regex(/^\+?[\d\s()-]{7,20}$/), code: z.string().trim() });

export async function verifyPhone(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const { t } = await getT();
  const parsed = PhoneSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("verify.errPhone") };
  if (parsed.data.code !== DEMO_SMS_CODE) return { error: t("verify.errCode") };
  const updated = await db.user.update({
    where: { id: user.id },
    data: { phone: parsed.data.phone, verificationLevel: Math.max(user.verificationLevel, 1) },
  });
  redirect(nextStepFor(updated));
}

const DOC_COUNTRIES = ["RS", "BA", "ME", "HR", "MK", "SI", "DE", "AT", "FR", "IT", "ES", "NL", "GB", "US", "OTHER"] as const;
const IdentitySchema = z.object({
  adult: z.literal("on"),
  path: z.enum(["A", "B", "DOC"]),
  docCountry: z.enum(DOC_COUNTRIES).optional(),
  simulateMinor: z.literal("on").optional(),
});

function sandboxId() {
  return Math.random().toString(36).slice(2, 10);
}

/**
 * Simulated level 2 check, three paths: A = Didit sandbox (ID + selfie + liveness), B = 5-min video call
 * with the team (no biometrics), DOC = document only. We keep only status, date, check ID, path, 18+ and
 * issuing country, never document images or numbers.
 */
export async function verifyIdentity(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("EXPLORER", "INSIDER");
  const { t } = await getT();
  if (user.verificationLevel < 1) return { error: t("verify.errLevel1") };
  const parsed = IdentitySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("verify.errAdult") };
  const d = parsed.data;
  const needsDoc = d.path !== "B";
  if (needsDoc && !d.docCountry) return { error: t("verify.errCountry") };
  // Sandbox scenario: the provider reports the person is under 18. Level stays 1.
  if (needsDoc && d.simulateMinor) return { error: t("verify.errMinor") };
  const now = new Date();
  await db.user.update({
    where: { id: user.id },
    data: {
      verificationLevel: 2,
      identityConsentAt: now,
      verificationPath: d.path,
      verifiedAt: now,
      verificationCheckId: d.path === "A" ? `didit-sandbox-${sandboxId()}` : d.path === "DOC" ? `didit-sandbox-doc-${sandboxId()}` : "team:demo",
      ageOver18: true,
      docCountry: needsDoc ? (d.docCountry ?? null) : null,
    },
  });
  revalidatePath("/", "layout");
  const back = formData.get("next");
  redirect(typeof back === "string" && back.startsWith("/") && !back.startsWith("//") ? back : "/profile");
}

/** Withdrawing consent drops level 2 (Go Local locked again). */
export async function withdrawIdentity() {
  const user = await requireUser("EXPLORER", "INSIDER");
  if (user.verificationLevel !== 2) return;
  await db.user.update({
    where: { id: user.id },
    data: { verificationLevel: 1, identityConsentAt: null, verificationPath: null, verifiedAt: null, verificationCheckId: null, ageOver18: null, docCountry: null },
  });
  revalidatePath("/", "layout");
}

/** Code of conduct, accepted before the first Go Local request. */
export async function acceptConduct(formData: FormData) {
  const user = await requireUser("EXPLORER", "INSIDER");
  if (formData.get("accept") !== "on") return;
  await db.user.update({ where: { id: user.id }, data: { conductAcceptedAt: new Date() } });
  const back = formData.get("next");
  revalidatePath("/", "layout");
  if (typeof back === "string" && back.startsWith("/") && !back.startsWith("//")) redirect(back);
}

// ---------------------------------------------------------------------------
// Profile settings
// ---------------------------------------------------------------------------

const ProfileSchema = z.object({
  bio: z.string().trim().max(400),
  phone: z.string().trim().max(30).optional(),
  trustedContact: z.string().trim().max(80).optional(),
  gender: z.enum(["F", "M", "X", ""]).optional(),
  videoIntroUrl: z.union([z.url().max(200), z.literal("")]).optional(),
  dataConsent: z.literal("on").optional(),
  acceptsNewExplorers: z.literal("on").optional(),
  allowTwinSuggestion: z.literal("on").optional(),
  linkedProfile: z.literal("on").optional(),
  acceptsDocOnly: z.literal("on").optional(),
  freeThisWeekend: z.literal("on").optional(),
});

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const { t } = await getT();
  const parsed = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("profile.errInvalid") };
  const d = parsed.data;
  await db.user.update({
    where: { id: user.id },
    data: {
      bio: maskContactInfo(d.bio).text,
      phone: d.phone || null,
      trustedContact: d.trustedContact || null,
      gender: d.gender || null,
      dataConsent: d.dataConsent === "on",
      ...(user.role === "INSIDER"
        ? {
            videoIntroUrl: d.videoIntroUrl || null,
            acceptsNewExplorers: d.acceptsNewExplorers === "on",
            allowTwinSuggestion: d.allowTwinSuggestion === "on",
            acceptsDocOnly: d.acceptsDocOnly === "on",
            freeThisWeekend: d.freeThisWeekend === "on",
          }
        : {}),
      ...(user.role === "EXPLORER" ? { linkedProfile: d.linkedProfile === "on" } : {}),
    },
  });
  revalidatePath("/profile");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Wanderer + Ourbanite on one account
// ---------------------------------------------------------------------------

/** Where to go after switching: the one missing piece of that mode first (trip dates / neighbourhood), else its home. */
function afterSwitch(u: { role: string; tripStart: Date | null; neighborhood: string | null }) {
  if (u.role === "EXPLORER" && !u.tripStart) return "/quiz";
  if (u.role === "INSIDER" && !u.neighborhood) return "/quiz";
  return homeFor(u.role);
}

/** Switch the active mode of a dual account. */
export async function switchMode(formData: FormData) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const to = formData.get("to");
  if (!isMeetRole(to) || to === user.role || !hasRole(user, to)) redirect(homeFor(user.role));
  const updated = await db.user.update({ where: { id: user.id }, data: { role: to, ...citySwap(user, to) } });
  revalidatePath("/", "layout");
  redirect(afterSwitch(updated));
}

/** "Become an Ourbanite too" / "be a Wanderer when I travel": add the other role and switch to it. */
export async function addRole(formData: FormData) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const to = formData.get("to");
  if (!isMeetRole(to) || hasRole(user, to)) redirect(homeFor(user.role));
  const updated = await db.user.update({
    where: { id: user.id },
    data: { roles: "EXPLORER,INSIDER", role: to, ...citySwap(user, to) },
  });
  revalidatePath("/", "layout");
  redirect(afterSwitch(updated));
}

/**
 * "Desktop view" on a phone: the layout then asks for a 1280px-wide viewport (the phone shows the desktop layout,
 * zoomed out). "auto" goes back to the normal responsive layout.
 */
export async function setView(formData: FormData) {
  const view = formData.get("view") === "desktop" ? "desktop" : "auto";
  const store = await cookies();
  if (view === "desktop") store.set("view", "desktop", { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
  else store.delete("view");
  revalidatePath("/", "layout");
}
