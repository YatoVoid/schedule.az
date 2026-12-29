import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { smsProvider } from "@/lib/sms";
import { emailProvider } from "@/lib/email";
import { logSecurityEvent } from "@/lib/security-log";
import { reserveSend, SendBudgetError } from "@/lib/send-budget";
import { getClientIp } from "@/lib/client-ip";
import { getT } from "@/lib/i18n/server";
import { smsAvailable } from "@/lib/sms";

const OTP_TTL_MINUTES = 10;
const OTP_WINDOW_MINUTES = 10;
const OTP_MAX_PER_WINDOW = 3;

// App-wide ceiling on OTP issuance, independent of which identity asked.
// The per-identifier limit above stops one number being spammed; this
// bounds the total SMS bill when an attacker cycles through many numbers
// (each of which would otherwise get its own 3 free sends). Set well above
// real launch traffic for Baku so it only bites during an actual burst.
// Per-IP limits and the daily SMS/email spending caps live in
// src/lib/send-budget.ts and are checked before any code is created.
const OTP_GLOBAL_PER_MINUTE = 20;
const OTP_GLOBAL_PER_HOUR = 200;
// Caps guesses against a single issued code, independent of codeHash, so an
// attacker can't brute-force the 6-digit space during the 10-minute TTL.
const OTP_MAX_VERIFY_ATTEMPTS = 5;

export type Identifier = { type: "phone"; value: string } | { type: "email"; value: string };

function hashCode(code: string) {
  return crypto
    .createHash("sha256")
    .update(`${code}:${process.env.SESSION_SECRET}`)
    .digest("hex");
}

function generateCode() {
  return crypto.randomInt(100000, 999999).toString();
}

export class OtpRateLimitError extends Error {
  constructor(message = "Too many codes requested. Try again shortly.") {
    super(message);
    this.name = "OtpRateLimitError";
  }
}

async function findOrCreateUser(identifier: Identifier) {
  if (identifier.type === "phone") {
    return prisma.user.upsert({
      where: { phone: identifier.value },
      update: {},
      create: { phone: identifier.value },
    });
  }
  return prisma.user.upsert({
    where: { email: identifier.value },
    update: {},
    create: { email: identifier.value },
  });
}

// An invite code proves consent to join a team. It is a separate purpose so
// whoever asked for it can't use it to sign in as that person.
export type OtpContext = { purpose: "LOGIN" } | { purpose: "STAFF_INVITE"; businessName: string };

export async function requestOtp(identifier: Identifier, context: OtpContext = { purpose: "LOGIN" }) {
  if (identifier.type === "phone" && !smsAvailable()) {
    throw new OtpRateLimitError("Text message codes aren't active yet. Use email to sign in.");
  }
  const now = Date.now();

  const [globalLastMinute, globalLastHour] = await Promise.all([
    prisma.otpCode.count({ where: { createdAt: { gte: new Date(now - 60_000) } } }),
    prisma.otpCode.count({ where: { createdAt: { gte: new Date(now - 60 * 60_000) } } }),
  ]);
  if (globalLastMinute >= OTP_GLOBAL_PER_MINUTE || globalLastHour >= OTP_GLOBAL_PER_HOUR) {
    await logSecurityEvent("OTP_LOCKED", { detail: "global OTP rate ceiling hit" });
    throw new OtpRateLimitError();
  }

  const since = new Date(now - OTP_WINDOW_MINUTES * 60_000);
  const recentCount = await prisma.otpCode.count({
    where: { user: { [identifier.type]: identifier.value }, createdAt: { gte: since } },
  });
  if (recentCount >= OTP_MAX_PER_WINDOW) {
    throw new OtpRateLimitError();
  }

  // Reserved before the account row is created, so a flood of made-up
  // numbers is stopped by the budget instead of filling the User table.
  try {
    await reserveSend({
      channel: identifier.type === "phone" ? "SMS" : "EMAIL",
      recipient: identifier.value,
      kind: "OTP",
      ip: await getClientIp(),
    });
  } catch (err) {
    if (err instanceof SendBudgetError) throw new OtpRateLimitError(err.message);
    throw err;
  }

  const user = await findOrCreateUser(identifier);

  const code = generateCode();
  await prisma.otpCode.create({
    data: {
      userId: user.id,
      purpose: context.purpose,
      codeHash: hashCode(code),
      expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60_000),
    },
  });

  const t = await getT();
  const vars = { code, minutes: OTP_TTL_MINUTES };
  const [subject, body, sms] =
    context.purpose === "STAFF_INVITE"
      ? [
          t("{store} wants to add you to its team", { store: context.businessName }),
          t("{store} wants to add you to its team on Schedule.az. Your code is {code}. Give it to them only if you agree.", { ...vars, store: context.businessName }),
          t("{store} wants to add you to its team on Schedule.az. Your code is {code}. Give it to them only if you agree.", { ...vars, store: context.businessName }),
        ]
      : [
          t("Your Schedule.az verification code"),
          t("Your verification code is {code}. It expires in {minutes} minutes.", vars),
          t("Schedule.az verification code: {code}", vars),
        ];
  if (identifier.type === "phone") await smsProvider.send(identifier.value, sms);
  else await emailProvider.send(identifier.value, subject, body);

  return { userId: user.id };
}

export async function verifyOtp(identifier: Identifier, code: string, purpose: OtpContext["purpose"] = "LOGIN") {
  const user =
    identifier.type === "phone"
      ? await prisma.user.findUnique({ where: { phone: identifier.value } })
      : await prisma.user.findUnique({ where: { email: identifier.value } });
  if (!user) return null;

  // Looked up by recency, not by codeHash, so a wrong guess still lands on
  // the row whose attempts counter needs incrementing/locking.
  const candidate = await prisma.otpCode.findFirst({
    where: {
      userId: user.id,
      purpose,
      consumedAt: null,
      expiresAt: { gte: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });
  if (!candidate) return null;

  // Count the guess before comparing, in one statement, so parallel requests
  // can't all read "under the limit" and each get a try.
  const counted = await prisma.otpCode.updateMany({
    where: { id: candidate.id, consumedAt: null, attempts: { lt: OTP_MAX_VERIFY_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count === 0) {
    await logSecurityEvent("OTP_LOCKED", { userId: user.id });
    return null;
  }

  if (candidate.codeHash !== hashCode(code)) {
    await logSecurityEvent("OTP_VERIFY_FAILED", { userId: user.id });
    return null;
  }

  const consumed = await prisma.otpCode.updateMany({
    where: { id: candidate.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (consumed.count === 0) return null;

  return user;
}
