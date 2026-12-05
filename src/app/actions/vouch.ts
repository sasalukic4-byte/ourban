"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { canGiveVouches } from "@/lib/golocal";
import { isBlockedBetween } from "@/lib/queries";

/** "Poznajem ovu osobu": checked again on the server (level 2, a held meetup, max 3, not self, once per pair). */
export async function vouchFor(formData: FormData) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const targetId = formData.get("targetId");
  if (typeof targetId !== "string" || targetId === user.id) return;
  const target = await db.user.findUnique({ where: { id: targetId }, select: { id: true, role: true } });
  if (!target || (target.role !== "INSIDER" && target.role !== "EXPLORER")) return;
  if (await isBlockedBetween(user.id, targetId)) return;
  const eligibility = await canGiveVouches(user);
  if (!eligibility.ok) return;
  await db.vouch.upsert({ where: { fromId_toId: { fromId: user.id, toId: targetId } }, create: { fromId: user.id, toId: targetId }, update: {} });
  revalidatePath(`/insiders/${targetId}`);
}
