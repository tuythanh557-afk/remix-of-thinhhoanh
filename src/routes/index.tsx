import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { getRequestOrigin } from "@/lib/origin.functions";
import { supabase } from "@/integrations/supabase/client";

const TITLE = "Thịnh Gia – 盛家";
const DESC = "Nam Đường Thịnh Thị · Gia phong trường tồn. Gia phả, Mùa 1 · Thế Điển 7 và Mùa 2 · Thế Điển 8.";

export const Route = createFileRoute("/")({
  loader: async () => ({ origin: await getRequestOrigin() }),
  head: ({ loaderData }) => {
    const img = loaderData ? `${loaderData.origin}/share-cover.jpg` : null;
    return {
      meta: [
        { title: TITLE },
        { name: "description", content: DESC },
        { property: "og:title", content: TITLE },
        { property: "og:description", content: DESC },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Thịnh Gia" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(img
          ? [
              { property: "og:image", content: img },
              { property: "og:image:width", content: "1200" },
              { property: "og:image:height", content: "630" },
              { name: "twitter:image", content: img },
            ]
          : []),
      ],
    };
  },
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [openingAdmin, setOpeningAdmin] = useState(false);

  function syncAuthToFrame(signedIn: boolean) {
    try {
      frameRef.current?.contentWindow?.postMessage(
        { type: "tg-auth-state", signedIn },
        window.location.origin,
      );
    } catch {
      // Ignore cross-origin or unloaded frame
    }
  }

  useEffect(() => {
    const onMessage = (e: MessageEvent<unknown>) => {
      if (e.origin !== window.location.origin) return;
      if (typeof e.data === "object" && e.data !== null && "type" in e.data && e.data.type === "tg-open-admin") {
        setOpeningAdmin(true);
        void navigate({ to: "/quan-tri" }).finally(() => setOpeningAdmin(false));
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
    };
  }, [navigate]);

  return (
    <>
      <iframe
        ref={frameRef}
        src="/thinh-gia.html"
        title={TITLE}
        onLoad={() => {
          void supabase.auth.getSession().then(({ data }) => syncAuthToFrame(!!data.session));
        }}
        className="fixed inset-0 h-full w-full border-0"
      />
      {openingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-xs">
          <p className="rounded-lg border bg-card px-4 py-2 text-sm text-foreground shadow-sm">
            Đang mở trang quản trị…
          </p>
        </div>
      )}
    </>
  );
}
