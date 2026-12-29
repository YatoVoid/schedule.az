"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n/client";
import type { MapStore } from "@/components/directory-map";

// Leaflet and its tiles load only when the map is opened.
const DirectoryMap = dynamic(() => import("@/components/directory-map").then((m) => m.DirectoryMap), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-muted" />,
});

export function MapDialog({ stores }: { stores: MapStore[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button size="lg" className="w-fit gap-2 rounded-full px-5" onClick={() => setOpen(true)}>
        {t("Open map")}
        <ArrowRightIcon aria-hidden className="size-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex h-[85dvh] max-w-[calc(100%-1rem)] flex-col p-2 sm:max-w-4xl" showCloseButton>
          <DialogHeader className="shrink-0 px-2 pt-1">
            <DialogTitle>{t("Map")}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-hidden rounded-xl border">
            {open && <DirectoryMap stores={stores} />}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
