"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, homeFor, nextStepFor, requireUser } from "@/lib/auth";
import { CITIES, areasFor } from "@/lib/cities";
import { DIMENSIONS, GROUP_SIZES, LANGUAGES, MEETUP_STYLES, type Profile } from "@/lib/matching";
import { getT, LANG_COOKIE } from "@/i18n/server";
import { isLang } from "@/i18n/names";

export type FormState = { error?: string; ok?: boolean } | undefined;

const RegisterSchema = z.object({
  name: z.string().trim().min(2).max(40),
  email: z.email().transform((s) => s.toLowerCase()),
  password: z.string().min(8).max(100),
  role: z.enum(["EXPLORER", "INSIDER", "PRO_GUIDE"]),
  // Data minimisation: only what matching and trust need. No address, no birth date, no ID number.
  country: z.string().trim().max(40).optional(),
  city: z.enum(CITIES),
  // Wanderer + Ourbanite on one account: the other role and the city that goes with it
  alsoOther: z.literal("on").optional(),
  otherCity: z.enum(CITIES).optional(),
  // Pro Guide: business name and license / APR registration number (checked by an admin -> level 3)
  agencyName: z.string().trim().max(80).optional(),
  licenseNo: z.string().trim().max(40).optional(),
  licenseKind: z.enum(["ORGANIZER", "INTERMEDIARY", "GUIDE"]).optional(),
  licenseExpiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  // Shown at registration: anonymous aggregates are used in partner reports. Opt-in, unticked by default.
  dataConsent: z.literal("on").optional(),
  privacyAck: z.literal("on"),
});

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t, lang } = await getT();
  const parsed = RegisterSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const field = String(parsed.error.issues[0].path[0] ?? "");
    const map: Record<string, string> = {
      name: t("auth.errName"),
      email: t("auth.errEmail"),
      password: t("auth.errPassword"),
      city: t("auth.errCity"),
      privacyAck: t("auth.errPrivacy"),
    };
    return { error: map[field] ?? t("common.errors.required") };
  }
  const d = parsed.data;
  if (d.role === "PRO_GUIDE" && (!d.agencyName || d.agencyName.length < 2 || !d.licenseNo || d.licenseNo.length < 3)) {
    return { error: t("auth.errLicense") };
  }
  // License expiry: the tours pause automatically when it passes (re-check 30 days before)
  const licenseExpiresAt = d.licenseExpiresAt ? new Date(`${d.licenseExpiresAt}T23:59:59`) : null;
  if (d.role === "PRO_GUIDE" && (!licenseExpiresAt || licenseExpiresAt.getTime() <= Date.now())) {
    return { error: t("auth.errLicenseDate") };
  }

  const exists = await db.user.findUnique({ where: { email: d.email } });
  if (exists) return { error: t("auth.errExists") };

  const dual = d.alsoOther === "on" && d.role !== "PRO_GUIDE";
  const user = await db.user.create({
    data: {
      ...(dual
        ? {
            roles: "EXPLORER,INSIDER",
            ...(d.role === "INSIDER" ? { tripCity: d.otherCity ?? d.city } : { homeCity: d.otherCity ?? d.city }),
          }
        : {}),
      name: d.name,
      email: d.email,
      role: d.role,
      city: d.city,
      lang,
      dataConsent: d.dataConsent === "on",
      country: d.role === "EXPLORER" ? d.country || null : null,
      passwordHash: await bcrypt.hash(d.password, 10),
      avatar: d.role === "INSIDER" ? "🧭" : d.role === "PRO_GUIDE" ? "🏢" : "🎒",
      ...(d.role === "PRO_GUIDE"
        ? {
            agency: {
              create: {
                name: d.agencyName!,
                licenseNo: d.licenseNo!,
                licenseKind: d.licenseKind ?? "ORGANIZER",
                licenseExpiresAt,
                city: d.city,
                description: "",
                status: "PENDING",
              },
            },
          }
        : {}),
    },
  });
  await createSession(user.id);
  redirect(nextStepFor(user));
}

const LoginSchema = z.object({ email: z.string().trim().toLowerCase(), password: z.string() });

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getT();
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("auth.errLogin") };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  // Same message for unknown email and wrong password: does not reveal which accounts exist.
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return { error: t("auth.errLogin") };
  }
  await createSession(user.id);
  if (isLang(user.lang)) (await cookies()).set(LANG_COOKIE, user.lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  redirect(nextStepFor(user));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

// ---------------------------------------------------------------------------
// 10-card quiz
// ---------------------------------------------------------------------------

const scale = (max: number) => z.number().int().min(1).max(max);

const QuizSchema = z.object({
  languages: z.array(z.enum(LANGUAGES)).min(1),
  tripStart: z.string().optional(),
  tripEnd: z.string().optional(),
  neighborhood: z.string().optional(),
  interests: z.record(z.enum(DIMENSIONS), z.number().int().min(0).max(3)),
  tempo: scale(5),
  timeOfDay: scale(5),
  budget: scale(3),
  styles: z.array(z.enum(MEETUP_STYLES)).min(1),
  group: z.enum(GROUP_SIZES),
  classicHidden: scale(5),
  spontaneity: scale(5),
});

export async function saveQuiz(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("EXPLORER", "INSIDER");
  const { t } = await getT();
  let payload: unknown;
  try {
    payload = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { error: t("common.errors.generic") };
  }
  const parsed = QuizSchema.safeParse(payload);
  if (!parsed.success) return { error: t("quiz.errIncomplete") };
  const d = parsed.data;
  if (DIMENSIONS.every((dim) => !d.interests[dim])) return { error: t("quiz.errInterests") };

  let tripStart: Date | null = null;
  let tripEnd: Date | null = null;
  if (user.role === "EXPLORER") {
    tripStart = d.tripStart ? new Date(d.tripStart) : null;
    tripEnd = d.tripEnd ? new Date(`${d.tripEnd}T23:59:00`) : null;
    if (!tripStart || !tripEnd || Number.isNaN(tripStart.getTime()) || Number.isNaN(tripEnd.getTime()) || tripEnd < tripStart) {
      return { error: t("quiz.errDates") };
    }
  }
  if (user.role === "INSIDER" && (!d.neighborhood || !areasFor(user.city).includes(d.neighborhood))) {
    return { error: t("quiz.errArea") };
  }

  const profile: Profile = {
    interests: Object.fromEntries(DIMENSIONS.map((dim) => [dim, d.interests[dim] ?? 0])) as Profile["interests"],
    tempo: d.tempo,
    timeOfDay: d.timeOfDay,
    budget: d.budget,
    classicHidden: d.classicHidden,
    spontaneity: d.spontaneity,
    styles: d.styles,
    group: d.group,
  };
  await db.user.update({
    where: { id: user.id },
    data: {
      profile: JSON.stringify(profile),
      languages: d.languages.join(","),
      ...(user.role === "EXPLORER" ? { tripStart, tripEnd } : { neighborhood: d.neighborhood }),
    },
  });
  redirect(user.profile ? homeFor(user.role) : "/wrapped");
}
