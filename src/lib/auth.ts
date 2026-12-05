import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";

/**
 * Minimal, auditable session handling:
 * - passwords hashed with bcrypt (see actions/auth.ts)
 * - session = signed JWT (HS256) in an httpOnly, sameSite=lax cookie
 * - the JWT holds only the user id, never personal data
 * - every page/action re-loads the user from the DB and checks the role on the server
 */

const COOKIE = "lokalac_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("SESSION_SECRET is missing or shorter than 32 characters (see .env.example)");
  }
  return new TextEncoder().encode(s);
}

export const ROLES = ["EXPLORER", "INSIDER", "PRO_GUIDE", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export async function createSession(userId: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

async function readSession(): Promise<{ userId: string } | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return payload.sub ? { userId: payload.sub } : null;
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const s = await readSession();
  if (!s) return null;
  return db.user.findUnique({ where: { id: s.userId } });
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** Loads the signed-in user or redirects to /login. With roles: redirects other roles to their home. */
export async function requireUser(...roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles.length > 0 && !roles.includes(user.role as Role)) redirect(homeFor(user.role));
  return user;
}

export function homeFor(role: string) {
  switch (role) {
    case "INSIDER":
      return "/insider";
    case "PRO_GUIDE":
      return "/pro";
    case "ADMIN":
      return "/admin";
    default:
      return "/explore";
  }
}

/** Where to send a user who just logged in or registered: unfinished onboarding first. */
export function nextStepFor(user: { role: string; verificationLevel: number; profile: string | null }) {
  if (user.role === "ADMIN") return "/admin";
  if (user.verificationLevel < 1) return "/verify";
  if (user.role === "PRO_GUIDE") return "/pro";
  if (!user.profile) return "/quiz";
  return homeFor(user.role);
}
