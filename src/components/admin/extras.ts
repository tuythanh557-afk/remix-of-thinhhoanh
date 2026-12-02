import { loadContent, saveContent } from "./content";
import type { Extras } from "@/lib/extras";

export const EXTRAS_KEY = ["content", "extra"] as const;

/** Saved tables, or the page's original ones when nothing has been saved yet. */
export async function loadExtras(): Promise<Extras> {
  const saved = await loadContent<Extras>("extra");
  if (saved) return saved;
  const res = await fetch("/mua-goc.json");
  if (!res.ok) throw new Error("Không tải được bảng gốc");
  return (await res.json()) as Extras;
}

export const saveExtras = (x: Extras) => saveContent("extra", x);
