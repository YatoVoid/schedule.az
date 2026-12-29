"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { eraseAccount } from "@/lib/deletion";
import type { ActionResult } from "@/app/login/actions";

export async function deleteAccountAction(): Promise<ActionResult> {
  const user = await requireUser("/account?tab=profile");
  const owns = await prisma.storeMember.count({ where: { userId: user.id, isOwner: true, active: true } });
  if (owns > 0) return { ok: false, error: "Delete your business first, in its Branding tab." };

  await eraseAccount(user.id);
  (await getSession()).destroy();
  redirect("/");
}
