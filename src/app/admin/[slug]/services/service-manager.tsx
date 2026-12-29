"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createServiceAction, deleteServiceAction, toggleServiceAction, updateServiceAction } from "./actions";
import { useT } from "@/lib/i18n/client";
import { formatPrice } from "@/lib/i18n/format";

type ServiceRow = {
  id: string;
  name: string;
  durationMin: number;
  priceAzn: string | null;
  active: boolean;
};

export function ServiceManager({ slug, services }: { slug: string; services: ServiceRow[] }) {
  const t = useT();
  const [name, setName] = useState("");
  const [duration, setDuration] = useState("30");
  const [price, setPrice] = useState("");
  const [isPending, startTransition] = useTransition();
  const [editing, setEditing] = useState<{ id: string; name: string; durationMin: string; priceAzn: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function handleSave() {
    if (!editing) return;
    const { id, ...input } = editing;
    startTransition(async () => {
      const result = await updateServiceAction(slug, id, input);
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      setEditing(null);
      toast.success(t("Saved"));
    });
  }

  function handleAdd() {
    startTransition(async () => {
      const result = await createServiceAction(slug, { name, durationMin: duration, priceAzn: price });
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      setName("");
      setPrice("");
      toast.success(t("Service added"));
    });
  }

  function handleToggle(id: string) {
    startTransition(async () => {
      const result = await toggleServiceAction(slug, id);
      if (!result.ok) toast.error(t(result.error));
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const result = await deleteServiceAction(slug, id);
      if (!result.ok) toast.error(t(result.error));
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-sage-line! bg-sage! [&_[data-slot=select-trigger]]:bg-card [&_input]:bg-card">
        <CardHeader>
          <CardTitle className="text-xl font-medium tracking-tight">{t("Add a service")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!isPending && name.trim()) handleAdd();
            }}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="svc-name">{t("Name")}</Label>
              <Input id="svc-name" value={name} onChange={(e) => setName(e.target.value)} className="h-12 text-base" placeholder={t("Men's haircut")} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="svc-duration">{t("Duration (min)")}</Label>
                <Input
                  id="svc-duration"
                  inputMode="numeric"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="h-12 text-base"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="svc-price">{t("Price (AZN)")}</Label>
                <Input
                  id="svc-price"
                  inputMode="decimal"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="h-12 text-base"
                  placeholder={t("Price in store")}
                />
              </div>
            </div>
            <Button type="submit" disabled={isPending || !name.trim()} className="h-12 text-base">
              {t("Add service")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        {services.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">{t("No services yet.")}</p>
        )}
        {services.map((service) =>
          editing?.id === service.id ? (
            <form
              key={service.id}
              className="surface enter flex flex-col gap-3 p-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!isPending) handleSave();
              }}
            >
              <Input
                aria-label={t("Name")}
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="h-11 text-base"
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  aria-label={t("Duration (min)")}
                  inputMode="numeric"
                  value={editing.durationMin}
                  onChange={(e) => setEditing({ ...editing, durationMin: e.target.value })}
                  className="h-11 text-base"
                />
                <Input
                  aria-label={t("Price (AZN)")}
                  inputMode="decimal"
                  placeholder={t("Price in store")}
                  value={editing.priceAzn}
                  onChange={(e) => setEditing({ ...editing, priceAzn: e.target.value })}
                  className="h-11 text-base"
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="h-11 flex-1" disabled={isPending}>
                  {t("Save")}
                </Button>
                <Button type="button" variant="outline" className="h-11" onClick={() => setEditing(null)}>
                  {t("Back")}
                </Button>
              </div>
            </form>
          ) : (
            <div key={service.id} className="surface flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="break-words text-base font-medium">{service.name}</p>
                <p className="text-sm text-muted-foreground">
                  {t("{n} min", { n: service.durationMin })} · {service.priceAzn ? formatPrice(service.priceAzn) : t("Price in store")}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  variant={service.active ? "default" : "outline"}
                  size="sm"
                  aria-pressed={service.active}
                  onClick={() => handleToggle(service.id)}
                >
                  {service.active ? t("Active") : t("Hidden")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setEditing({
                      id: service.id,
                      name: service.name,
                      durationMin: String(service.durationMin),
                      priceAzn: service.priceAzn ?? "",
                    })
                  }
                >
                  {t("Edit")}
                </Button>
                {deletingId === service.id ? (
                  <Button variant="destructive" size="sm" onClick={() => handleDelete(service.id)} onBlur={() => setDeletingId(null)}>
                    {t("Confirm delete")}
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => setDeletingId(service.id)}>
                    {t("Delete")}
                  </Button>
                )}
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  );
}
