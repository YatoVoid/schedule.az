"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { PhoneIcon, KeyRoundIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { isDevTestPhone } from "@/lib/phone";
import { useT } from "@/lib/i18n/client";
import { sendStaffInviteCodeAction, confirmStaffInviteAction, removeStaffAction } from "./actions";

type MemberRow = { id: string; phone: string | null; name: string | null; role: "ADMIN" | "STAFF" };

export function StaffManager({
  slug,
  members,
  currentMemberId,
}: {
  slug: string;
  members: MemberRow[];
  currentMemberId: string;
}) {
  const t = useT();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [role, setRole] = useState<"ADMIN" | "STAFF">("STAFF");
  const [codeSent, setCodeSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSendCode() {
    startTransition(async () => {
      const result = await sendStaffInviteCodeAction(slug, phone);
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      setCodeSent(true);
      toast.success(
        isDevTestPhone(phone) ? "0000" : t("Code sent. Have them read it back to you."),
      );
    });
  }

  function handleConfirm() {
    startTransition(async () => {
      const result = await confirmStaffInviteAction(slug, phone, code, role);
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      setPhone("");
      setCode("");
      setCodeSent(false);
      toast.success(t("Added to your team"));
    });
  }

  function handleRemove(id: string) {
    startTransition(async () => {
      const result = await removeStaffAction(slug, id);
      if (!result.ok) toast.error(t(result.error));
    });
  }

  const phoneValid = isDevTestPhone(phone) || (phone.includes("@") ? phone.trim().length >= 5 : phone.trim().length >= 9);

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-sage-line! bg-sage! [&_[data-slot=select-trigger]]:bg-card [&_input]:bg-card">
        <CardHeader>
          <CardTitle className="text-xl font-medium tracking-tight">{t("Add to your team")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (isPending) return;
              if (!codeSent) handleSendCode();
              else handleConfirm();
            }}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="staff-phone">{t("Phone number or email")}</Label>
              <div className="relative">
                <PhoneIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="staff-phone"
                  placeholder={t("050 123 45 67 or name@example.com")}
                  value={phone}
                  disabled={codeSent}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-12 pl-10 text-base"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {codeSent
                  ? t("A code was sent. Have them read it back to you below.")
                  : t("They get a verification code first, so you can only add someone who really holds that contact.")}
              </p>
            </div>

            {codeSent && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="staff-code">{t("Verification code")}</Label>
                <div className="relative">
                  <KeyRoundIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="staff-code"
                    inputMode="numeric"
                    autoFocus
                    placeholder={isDevTestPhone(phone) ? "0000" : "123456"}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="h-12 pl-10 text-base"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCodeSent(false);
                    setCode("");
                  }}
                  className="w-fit text-xs text-muted-foreground underline underline-offset-4"
                >
                  {t("Use a different contact")}
                </button>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <Label htmlFor="staff-role">{t("Role")}</Label>
              <Select value={role} onValueChange={(v) => setRole((v as "ADMIN" | "STAFF") ?? "STAFF")}>
                <SelectTrigger id="staff-role" className="w-full px-3 text-base data-[size=default]:h-12">
                  <SelectValue>{(v: string) => t(v === "ADMIN" ? "Admin" : "Staff")}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="STAFF">{t("Staff")}</SelectItem>
                  <SelectItem value="ADMIN">{t("Admin")}</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {role === "ADMIN" ? t("Full access, same as you.") : t("Sees only their own calendar and bookings.")}
              </p>
            </div>

            <Button
              type="submit"
              
              disabled={isPending || (!codeSent && !phoneValid) || (codeSent && code.trim().length === 0)}
              className="h-12 text-base"
            >
              {codeSent ? t("Confirm and add to team") : t("Send verification code")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        {members.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">{t("No team members yet.")}</p>
        )}
        {members.map((member) => (
          <div key={member.id} className="surface flex items-center justify-between gap-3 p-4">
            <Link href={`/admin/${slug}/staff/${member.id}`} className="flex min-w-0 items-center gap-3">
              <Avatar className="size-10">
                <AvatarFallback className="bg-sage-soft text-xs font-semibold text-primary">
                  {member.name
                    ? member.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()
                    : (member.phone ?? "??").slice(-2)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="break-words text-base font-medium">{member.name ?? t("Unnamed")}</p>
                <p className="break-words text-sm text-muted-foreground">{member.phone}</p>
              </div>
            </Link>
            <div className="flex shrink-0 items-center gap-2">
              <Badge variant={member.role === "ADMIN" ? "default" : "outline"}>
                {t(member.role === "ADMIN" ? "Admin" : "Staff")}
              </Badge>
              {member.id !== currentMemberId && (
                <Button variant="ghost" size="sm" onClick={() => handleRemove(member.id)}>
                  {t("Remove")}
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
