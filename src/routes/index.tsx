import { createFileRoute } from "@tanstack/react-router";
import { getRequestOrigin } from "@/lib/origin.functions";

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
  return <iframe src="/thinh-gia.html" title={TITLE} className="fixed inset-0 h-full w-full border-0" />;
}
