"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n/client";
import type { ActionResult } from "@/app/login/actions";

// Two steps, and typing the word for anything that can't be undone.
export function ConfirmDelete({
  label,
  warning,
  word,
  prompt,
  onConfirm,
}: {
  label: string;
  warning: string;
  word: string;
  prompt: string;
  onConfirm: (typed: string) => Promise<ActionResult>;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [isPending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button variant="ghost" className="self-start px-0 text-destructive hover:bg-transparent hover:underline" onClick={() => setOpen(true)}>
        {label}
      </Button>
    );
  }

  return (
    <form
      className="enter flex flex-col gap-3 rounded-xl border border-destructive/30 bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await onConfirm(typed);
          if (result && !result.ok) toast.error(t(result.error));
        });
      }}
    >
      <p className="text-sm">{warning}</p>
      <label className="flex flex-col gap-2 text-sm">
        {prompt}
        <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="h-11" />
      </label>
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" className="h-11 flex-1" disabled={isPending || typed.trim() !== word}>
          {label}
        </Button>
        <Button type="button" variant="outline" className="h-11" onClick={() => setOpen(false)}>
          {t("Back")}
        </Button>
      </div>
    </form>
  );
}
