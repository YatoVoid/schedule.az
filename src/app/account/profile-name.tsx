"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setNameAction } from "@/app/[slug]/actions";

export function ProfileName({ initialName, identifier }: { initialName: string | null; identifier: string }) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(initialName ?? "");
  const [savedName, setSavedName] = useState(initialName);
  const [isPending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const result = await setNameAction(name);
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      setSavedName(name.trim());
      setEditing(false);
      toast.success(t("Saved"));
    });
  }

  if (editing) {
    return (
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isPending && name.trim().length >= 2) save();
        }}
      >
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("Your name")}
          className="h-9 max-w-48 text-sm"
          autoFocus
        />
        <Button type="submit" size="sm" disabled={isPending || name.trim().length < 2}>
          {t("Save")}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
          {t("Cancel")}
        </Button>
      </form>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-sm text-muted-foreground">{savedName ?? identifier}</p>
      <Button size="sm" variant="ghost" className="h-auto min-h-9 py-1 text-left whitespace-normal" onClick={() => setEditing(true)}>
        {savedName ? t("Change name") : t("Add your name")}
      </Button>
    </div>
  );
}
