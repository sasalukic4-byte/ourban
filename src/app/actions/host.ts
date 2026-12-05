"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { DIMENSIONS } from "@/lib/matching";
import { POINTS } from "@/lib/pricing";
import { maskContactInfo } from "@/lib/privacy";
import type { FormState } from "./auth";

const ExperienceSchema = z.object({
  title: z.string().trim().min(5, "Naslov je prekratak").max(80),
  description: z.string().trim().min(20, "Opis mora imati bar 20 karaktera").max(600),
  category: z.enum(DIMENSIONS),
  durationMinutes: z.coerce.number().int().min(30).max(720),
  pricePerPerson: z.coerce.number().int().min(0).max(500),
  maxGroup: z.coerce.number().int().min(1).max(20),
  area: z.string().trim().min(2).max(60),
});

export async function createExperience(_prev: FormState, formData: FormData): Promise<FormState> {
  const host = await requireUser("LOCAL");
  const parsed = ExperienceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.experience.create({
    data: {
      ...parsed.data,
      description: maskContactInfo(parsed.data.description).text,
      localId: host.id,
    },
  });
  revalidatePath("/host");
  return {};
}

export async function toggleExperience(formData: FormData) {
  const host = await requireUser("LOCAL");
  const id = String(formData.get("experienceId") ?? "");
  const exp = await db.experience.findUnique({ where: { id } });
  if (!exp || exp.localId !== host.id) return;
  await db.experience.update({ where: { id }, data: { active: !exp.active } });
  revalidatePath("/host");
}

const TipSchema = z.object({
  title: z.string().trim().min(5, "Naslov je prekratak").max(80),
  description: z.string().trim().min(20, "Opis mora imati bar 20 karaktera").max(500),
  category: z.enum(DIMENSIONS),
  area: z.string().trim().min(2).max(60),
});

/** Locals share hidden gems and earn points, our "local knowledge" content engine. */
export async function createTip(_prev: FormState, formData: FormData): Promise<FormState> {
  const host = await requireUser("LOCAL");
  const parsed = TipSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.$transaction([
    db.tip.create({
      data: { ...parsed.data, description: maskContactInfo(parsed.data.description).text, authorId: host.id },
    }),
    db.user.update({ where: { id: host.id }, data: { points: { increment: POINTS.localTip } } }),
  ]);
  revalidatePath("/tips");
  revalidatePath("/host");
  return {};
}

const ProfileSchema = z.object({
  bio: z.string().trim().max(400),
  phone: z.string().trim().max(30).optional(),
});

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.user.update({
    where: { id: user.id },
    data: { bio: maskContactInfo(parsed.data.bio).text, phone: parsed.data.phone || null },
  });
  revalidatePath("/profile");
  return {};
}

/**
 * Demo-only identity verification. In production: redirect to a KYC provider
 * (e.g. Onfido / Veriff); we store only the result flag, never ID documents.
 */
export async function simulateVerification() {
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { verified: true } });
  revalidatePath("/profile");
  revalidatePath("/host");
}
