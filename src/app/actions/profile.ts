"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser, nextStepFor, requireUser } from "@/lib/auth";
import { isCity } from "@/lib/cities";
import { isLang } from "@/i18n/names";
import { getT, LANG_COOKIE } from "@/i18n/server";
import { maskContactInfo } from "@/lib/privacy";
import { PASS_PLANS } from "@/lib/pass";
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
// Level 2: identity document + selfie via a KYC provider (simulated) after an explicit consent screen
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

const IdentitySchema = z.object({ consent: z.literal("on"), adult: z.literal("on") });

/** Simulated identity check. We keep only the status and the date, never document images. */
export async function verifyIdentity(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("EXPLORER", "INSIDER");
  const { t } = await getT();
  if (user.verificationLevel < 1) return { error: t("verify.errLevel1") };
  const parsed = IdentitySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("verify.errConsent") };
  await db.user.update({ where: { id: user.id }, data: { verificationLevel: 2, identityConsentAt: new Date() } });
  revalidatePath("/", "layout");
  const back = formData.get("next");
  redirect(typeof back === "string" && back.startsWith("/") && !back.startsWith("//") ? back : "/profile");
}

/** Withdrawing consent drops level 2 (Go Local locked again). */
export async function withdrawIdentity() {
  const user = await requireUser("EXPLORER", "INSIDER");
  if (user.verificationLevel !== 2) return;
  await db.user.update({ where: { id: user.id }, data: { verificationLevel: 1, identityConsentAt: null } });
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
          }
        : {}),
      ...(user.role === "EXPLORER" ? { linkedProfile: d.linkedProfile === "on" } : {}),
    },
  });
  revalidatePath("/profile");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// City Pass (simulated purchase; production: Stripe Checkout in test mode)
// ---------------------------------------------------------------------------

export async function activatePass(formData: FormData) {
  const user = await requireUser("EXPLORER");
  const plan = PASS_PLANS.find((p) => p.id === formData.get("plan"));
  if (!plan) return;
  const base = user.passUntil && user.passUntil > new Date() ? user.passUntil : new Date();
  await db.user.update({
    where: { id: user.id },
    data: { passPlan: plan.id, passUntil: new Date(base.getTime() + plan.days * 86400_000) },
  });
  revalidatePath("/", "layout");
  redirect("/pass?ok=1");
}
