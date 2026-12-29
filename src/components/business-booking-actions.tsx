"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n/client";
import type { ActionResult } from "@/app/login/actions";

// What a business can do with a confirmed appointment: before it starts,
// cancel it; after, record how it went.
export function BusinessBookingActions({
  started,
  onComplete,
  onCancel,
  onNoShow,
}: {
  started: boolean;
  onComplete: (price: string) => Promise<ActionResult>;
  onCancel: (note: string) => Promise<ActionResult>;
  onNoShow: () => Promise<ActionResult>;
}) {
  const t = useT();
  const [mode, setMode] = useState<"idle" | "complete" | "cancel" | "noshow">("idle");
  const [text, setText] = useState("");
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult>, done: string) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      setMode("idle");
      toast.success(t(done));
    });
  }

  if (mode === "idle") {
    return (
      <div className="flex flex-wrap gap-2">
        {started ? (
          <>
            <Button variant="outline" onClick={() => setMode("complete")}>
              {t("Mark as completed")}
            </Button>
            <Button variant="ghost" onClick={() => setMode("noshow")}>
              {t("Didn't show up")}
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={() => setMode("cancel")}>
            {t("Cancel appointment")}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="enter flex flex-col gap-2">
      {mode === "complete" && (
        <Input
          inputMode="decimal"
          aria-label={t("Amount charged (AZN), optional")}
          placeholder={t("Amount charged (AZN), optional")}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="h-11"
        />
      )}
      {mode === "cancel" && (
        <Textarea
          maxLength={500}
          aria-label={t("Message the customer (optional)")}
          placeholder={t("Message the customer (optional)")}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      )}
      <div className="flex gap-2">
        <Button
          variant={mode === "complete" ? "default" : "destructive"}
          className="h-11 flex-1"
          disabled={isPending}
          onClick={() => {
            if (mode === "complete") run(() => onComplete(text), "Marked as completed");
            else if (mode === "cancel") run(() => onCancel(text), "Appointment cancelled");
            else run(onNoShow, "Marked as a no-show");
          }}
        >
          {mode === "complete" ? t("Confirm completed") : mode === "cancel" ? t("Yes, cancel it") : t("Confirm no-show")}
        </Button>
        <Button
          variant="outline"
          className="h-11"
          onClick={() => {
            setMode("idle");
            setText("");
          }}
        >
          {t("Back")}
        </Button>
      </div>
    </div>
  );
}
