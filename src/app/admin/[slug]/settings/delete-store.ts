"use server";

import { redirect } from "next/navigation";
import { requireStoreAdmin } from "@/lib/auth";
import { deleteStore } from "@/lib/deletion";
import type { ActionResult } from "@/app/login/actions";

export async function deleteStoreAction(slug: string, typedName: string): Promise<ActionResult> {
  const { user, membership } = await requireStoreAdmin(slug);
  if (!membership.isOwner) return { ok: false, error: "Only the person who created the business can delete it" };
  if (typedName.trim() !== membership.store.name.trim()) return { ok: false, error: "The name doesn't match" };

  await deleteStore(membership.storeId, user.id);
  redirect("/account?tab=profile");
}
