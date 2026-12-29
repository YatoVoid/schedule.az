"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { LOCALE_COOKIE, isLocale } from "./core";

export async function setLocaleAction(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  // Remembered on the account too, so emails arrive in the same language.
  const { userId } = await getSession();
  if (userId) await prisma.user.updateMany({ where: { id: userId }, data: { locale } });
  revalidatePath("/", "layout");
}
