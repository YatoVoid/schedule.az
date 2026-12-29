"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PhoneIcon, MailIcon, KeyRoundIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TermsCheckbox } from "@/components/terms-checkbox";
import { useT } from "@/lib/i18n/client";
import { sendOtpAction, verifyOtpAction, type LoginMethod } from "./actions";

// Used by /login and inline in the booking flow.
export function LoginForm({
  next,
  smsReady,
  onVerified,
}: {
  next?: string;
  // False until a text message gateway is configured: email is offered first.
  smsReady: boolean;
  // Stay on the page instead of redirecting.
  onVerified?: () => void | Promise<void>;
}) {
  const t = useT();
  const router = useRouter();
  const [method, setMethod] = useState<LoginMethod>(smsReady ? "phone" : "email");
  const [step, setStep] = useState<"identifier" | "code">("identifier");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  // Animate fields only after the user switches them, not on first paint.
  const [swapped, setSwapped] = useState(false);

  const isDevBypass =
    process.env.NODE_ENV !== "production" && method === "phone" && /^\d{4}$/.test(identifier.trim());
  const canSend = acceptedTerms && (isDevBypass || identifier.trim().length >= (method === "phone" ? 9 : 5));
  const canVerify = isDevBypass ? code === "0000" : code.length === 6;

  function send() {
    setError(null);
    startTransition(async () => {
      const result = await sendOtpAction(method, identifier, acceptedTerms);
      if (!result.ok) return setError(result.error);
      setStep("code");
    });
  }

  function verify() {
    setError(null);
    startTransition(async () => {
      const result = await verifyOtpAction(method, identifier, code, acceptedTerms, next);
      if (!result.ok) return setError(result.error);
      if (onVerified) return onVerified();
      router.push(result.redirectTo ?? "/");
    });
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (isPending) return;
        if (step === "identifier") {
          if (canSend) send();
        } else if (canVerify) verify();
      }}
    >
      {step === "identifier" ? (
        <>
          <div className={`flex flex-col gap-2 ${swapped ? "enter" : ""}`}>
            <Label htmlFor="identifier">{method === "phone" ? t("Phone number") : t("Email address")}</Label>
            <div className="relative">
              {method === "phone" ? (
                <PhoneIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              ) : (
                <MailIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              )}
              <Input
                id="identifier"
                key={method}
                type={method === "phone" ? "tel" : "email"}
                autoComplete={method === "phone" ? "tel" : "email"}
                placeholder={method === "phone" ? "050 123 45 67" : "you@example.com"}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="h-12 pl-10 text-base"
              />
            </div>
            {method === "phone" && !smsReady && (
              <p className="text-sm text-coral">{t("Text message codes aren't active yet. Use email to sign in.")}</p>
            )}
          </div>
          <TermsCheckbox id="terms" checked={acceptedTerms} onChange={setAcceptedTerms} />
        </>
      ) : (
        <div className="enter flex flex-col gap-2">
          <Label htmlFor="code">{t("Enter the 6-digit code")}</Label>
          <div className="relative">
            <KeyRoundIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder={isDevBypass ? "0000" : "123456"}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="h-12 pl-10 text-base tracking-[0.3em]"
              autoFocus
            />
          </div>
          <p className="text-sm break-words text-muted-foreground">
            {t("Sent to {identifier}", { identifier })}
            {method === "email" && ` ${t("Check your inbox and spam folder.")}`}
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      )}

      <Button type="submit" size="lg" className="h-12 text-base" disabled={isPending || (step === "identifier" ? !canSend : !canVerify)}>
        {step === "identifier"
          ? isPending ? t("Sending...") : t("Send code")
          : isPending ? t("Verifying...") : t("Verify and continue")}
      </Button>

      <button
        type="button"
        className="min-h-11 text-sm text-muted-foreground underline underline-offset-4"
        onClick={() => {
          setError(null);
          setSwapped(true);
          setCode("");
          if (step === "code") return setStep("identifier");
          setMethod(method === "phone" ? "email" : "phone");
          setIdentifier("");
        }}
      >
        {step === "code"
          ? t("Start again")
          : method === "phone" ? t("Sign in with email instead") : t("Use a phone number instead")}
      </button>
    </form>
  );
}
