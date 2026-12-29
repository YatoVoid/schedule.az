import { DropletsIcon, DumbbellIcon, ScissorsIcon, SmileIcon, UtensilsIcon, type LucideIcon } from "lucide-react";

// Store.category is free text, so the homepage chips match on keywords in
// the three languages owners write in.
export const CATEGORY_GROUPS: { key: string; label: string; icon: LucideIcon; keywords: string[] }[] = [
  { key: "restaurants", label: "Restaurants", icon: UtensilsIcon, keywords: ["restaurant", "cafe", "café", "restoran", "kafe", "ресторан", "кафе"] },
  { key: "salons", label: "Salons", icon: ScissorsIcon, keywords: ["salon", "barber", "hair", "beauty", "nail", "bərbər", "gözəllik", "салон", "барбер"] },
  { key: "spas", label: "Spas", icon: DropletsIcon, keywords: ["spa", "massage", "masaj", "hamam", "hammam", "спа", "массаж"] },
  { key: "fitness", label: "Fitness", icon: DumbbellIcon, keywords: ["gym", "fitness", "yoga", "pilates", "idman", "фитнес"] },
  { key: "entertainment", label: "Entertainment", icon: SmileIcon, keywords: ["entertainment", "karaoke", "bowling", "game", "əyləncə", "развлеч"] },
];
