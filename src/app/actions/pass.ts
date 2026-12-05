"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PASS_PLANS, canRefundPass } from "@/lib/pass";
import { passUsedSince } from "@/lib/pass-usage";

/** Simulated purchase (Stripe test mode in production). Per trip, no auto-renewal. */
export async function buyPass(formData: FormData) {
  const user = await requireUser("EXPLORER");
  const plan = PASS_PLANS.find((p) => p.id === formData.get("plan"));
  if (!plan) return;
  const now = new Date();
  const base = user.passUntil && user.passUntil > now ? user.passUntil : now;
  await db.user.update({
    where: { id: user.id },
    data: {
      passPlan: plan.id,
      passPeople: plan.people,
      passPurchasedAt: now,
      passUntil: new Date(base.getTime() + plan.days * 86400_000),
    },
  });
  revalidatePath("/", "layout");
  redirect("/pass?ok=1");
}

/** Refund if the pass was not used within 24 hours of purchase. */
export async function refundPass() {
  const user = await requireUser("EXPLORER");
  if (!user.passPurchasedAt) return;
  const used = await passUsedSince(user.id, user.passPurchasedAt);
  if (!canRefundPass(user, used)) redirect("/pass?refund=no");
  await db.user.update({
    where: { id: user.id },
    data: { passUntil: null, passPlan: null, passPeople: 1, passPurchasedAt: null },
  });
  revalidatePath("/", "layout");
  redirect("/pass?refund=ok");
}
