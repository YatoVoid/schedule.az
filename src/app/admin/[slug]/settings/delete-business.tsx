"use client";

import { ConfirmDelete } from "@/components/confirm-delete";
import { useT } from "@/lib/i18n/client";
import { deleteStoreAction } from "./delete-store";

export function DeleteBusiness({ slug, name }: { slug: string; name: string }) {
  const t = useT();
  return (
    <ConfirmDelete
      label={t("Delete this business")}
      warning={t("The public page, services, team, bookings, reviews and photos are removed, and customers with upcoming bookings are told. This can't be undone.")}
      word={name.trim()}
      prompt={t("Type {name} to confirm", { name })}
      onConfirm={(typed) => deleteStoreAction(slug, typed)}
    />
  );
}
