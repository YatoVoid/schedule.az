import type { Prisma } from "@prisma/client";

// A business appears in the directory and sitemap once a customer could book
// it: at least one service, and someone with working hours.
export const LISTED_STORE = {
  services: { some: { active: true, archived: false } },
  members: { some: { active: true, availability: { some: {} } } },
} satisfies Prisma.StoreWhereInput;
