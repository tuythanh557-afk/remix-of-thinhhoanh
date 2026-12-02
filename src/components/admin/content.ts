import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export async function loadContent<T>(key: string): Promise<T | null> {
  const { data, error } = await supabase.from("site_content").select("data").eq("key", key).maybeSingle();
  if (error) throw error;
  return (data?.data as T | undefined) ?? null;
}

export async function saveContent(key: string, data: unknown) {
  const { error } = await supabase
    .from("site_content")
    .upsert({ key, data: data as NonNullable<Json>, updated_at: new Date().toISOString() });
  if (error) throw error;
}
