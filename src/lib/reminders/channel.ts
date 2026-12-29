import type { ReminderChannel } from "@prisma/client";
import { smsAvailable } from "@/lib/sms";

// A phone number wins while text messages can actually be sent. Without an
// SMS gateway an account that also has an email gets email instead, and a
// phone-only one gets nothing rather than a message that goes nowhere.
export function pickChannel(user: { phone: string | null; email: string | null }): ReminderChannel | null {
  if (user.phone && smsAvailable()) return "SMS";
  if (user.email) return "EMAIL";
  return null;
}
