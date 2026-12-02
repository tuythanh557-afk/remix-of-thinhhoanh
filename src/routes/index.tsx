import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Thịnh Gia – 盛家" }, { name: "description", content: "Thịnh Gia – 盛家" }] }),
  component: Index,
});

function Index() {
  return (
    <iframe
      src="/thinh-gia.html"
      title="Thịnh Gia – 盛家"
      className="fixed inset-0 h-full w-full border-0"
    />
  );
}
