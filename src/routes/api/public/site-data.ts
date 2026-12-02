import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/api/public/site-data")({
  server: {
    handlers: {
      GET: async () => {
        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !key) {
          return Response.json({ characters: {}, content: {} }, { headers: { "Cache-Control": "no-store" } });
        }
        const supabasePublic = createClient<Database>(url, key, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
          global: {
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
              h.set("apikey", key);
              return fetch(input, { ...init, headers: h });
            },
          },
        });
        const [charsRes, contentRes] = await Promise.all([
          supabasePublic.from("characters").select("season, data").order("season", { ascending: true }).order("sort", { ascending: true }),
          supabasePublic.from("site_content").select("key, data"),
        ]);
        const characters: Record<string, unknown[]> = {};
        for (const row of charsRes.data ?? []) {
          const k = String(row.season);
          (characters[k] ??= []).push(row.data);
        }
        const content: Record<string, unknown> = {};
        for (const row of contentRes.data ?? []) {
          content[row.key] = row.data;
        }
        return Response.json(
          { characters, content },
          { headers: { "Cache-Control": "no-store" } },
        );
      },
    },
  },
});