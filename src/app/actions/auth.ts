"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, homeFor, requireUser } from "@/lib/auth";
import { QUIZ, vectorFromAnswers, LANGUAGE_LABELS } from "@/lib/matching";
import { CITIES } from "@/lib/cities";

export type FormState = { error?: string } | undefined;

const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Ime je prekratko").max(40),
  email: z.email("Neispravan email").transform((s) => s.toLowerCase()),
  password: z.string().min(8, "Lozinka mora imati bar 8 karaktera").max(100),
  role: z.enum(["TOURIST", "LOCAL"]),
  // Data minimisation: only what matching and trust need. No address, no birth date, no ID number.
  country: z.string().trim().max(40).optional(),
  city: z.enum(CITIES, "Izaberite grad"),
  // Explicit, optional, unticked by default (GDPR: consent must be freely given and specific).
  dataConsent: z.literal("on").optional(),
});

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = RegisterSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password, role, country, city, dataConsent } = parsed.data;

  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return { error: "Nalog sa tim emailom već postoji" };

  const user = await db.user.create({
    data: {
      name,
      email,
      role,
      city,
      dataConsent: dataConsent === "on",
      country: role === "TOURIST" ? country || null : null,
      passwordHash: await bcrypt.hash(password, 10),
      avatar: role === "LOCAL" ? "🧭" : "🎒",
    },
  });
  await createSession(user.id, role);
  redirect("/quiz");
}

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string(),
});

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Unesite email i lozinku" };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  // Same message for unknown email and wrong password: does not reveal which accounts exist.
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return { error: "Pogrešan email ili lozinka" };
  }
  await createSession(user.id, user.role as "TOURIST" | "LOCAL");
  redirect(user.interests ? homeFor(user.role) : "/quiz");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

const QuizSchema = z.object({
  answers: z.record(z.string(), z.enum(["a", "b"])),
  languages: z.array(z.enum(Object.keys(LANGUAGE_LABELS) as [string, ...string[]])).min(1),
  bio: z.string().trim().max(300).optional(),
});

export async function saveQuiz(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  let payload: unknown;
  try {
    payload = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { error: "Neispravni podaci" };
  }
  const parsed = QuizSchema.safeParse(payload);
  if (!parsed.success) return { error: "Izaberite bar jedan jezik" };
  const valid = QUIZ.every((q) => parsed.data.answers[q.id]);
  if (!valid) return { error: "Odgovorite na sva pitanja" };

  await db.user.update({
    where: { id: user.id },
    data: {
      interests: JSON.stringify(vectorFromAnswers(parsed.data.answers)),
      languages: parsed.data.languages.join(","),
      ...(parsed.data.bio ? { bio: parsed.data.bio } : {}),
    },
  });
  redirect(homeFor(user.role));
}
