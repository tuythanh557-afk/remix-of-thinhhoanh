import { useQuery } from "@tanstack/react-query";
import writeExcelFile from "write-excel-file/browser";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import type { CharData } from "@/lib/characters";
import { buildSheets, type Backup } from "@/lib/export";
import type { TreeModel } from "@/lib/tree";
import { loadExtras } from "./extras";

/** Loads everything and prepares both files up front, so the download buttons act immediately on click. */
async function prepare() {
  const [chars, content, extra] = await Promise.all([
    supabase.from("characters").select("season, data").order("season").order("sort"),
    supabase.from("site_content").select("key, data"),
    loadExtras(),
  ]);
  if (chars.error) throw chars.error;
  if (content.error) throw content.error;
  const characters: Record<string, CharData[]> = { "1": [], "2": [] };
  for (const r of chars.data ?? []) (characters[String(r.season)] ??= []).push(r.data as CharData);
  const c: Record<string, unknown> = {};
  for (const r of content.data ?? []) c[r.key] = r.data;
  const backup: Backup = {
    exportedAt: new Date().toISOString(),
    characters,
    tree: (c["tree"] as TreeModel | undefined) ?? null,
    extra,
    gallery: c["gallery"] ?? null,
    texts: c["texts"] ?? null,
  };
  const sheets = buildSheets(backup);
  const xlsx = await writeExcelFile(
    sheets.map((s) => ({
      sheet: s.name,
      stickyRowsCount: 1,
      columns: s.header.map((h, i) => ({ width: Math.min(60, Math.max(h.length, ...s.rows.map((r) => (r[i] ?? "").length)) + 2) })),
      data: [s.header.map((h) => ({ value: h, fontWeight: "bold" as const })), ...s.rows.map((r) => s.header.map((_, i) => (r[i] ? { value: r[i]! } : null)))],
    })),
  ).toBlob();
  const json = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  return { xlsx, json, sheets, treeCount: sheets.find((s) => s.name === "Gia phả")?.rows.length ?? 0, characters };
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function BackupPanel() {
  const q = useQuery({ queryKey: ["backup"], queryFn: prepare, staleTime: 0, gcTime: 0 });
  const day = new Date().toISOString().slice(0, 10);

  if (q.isError)
    return (
      <div className="rounded-xl border bg-card p-6 text-center">
        <p>Không chuẩn bị được tệp sao lưu.</p>
        <Button className="mt-3" variant="outline" onClick={() => void q.refetch()}>Thử lại</Button>
      </div>
    );

  return (
    <div className="space-y-4 rounded-xl border bg-card p-6">
      <div>
        <h2 className="text-lg font-semibold">Sao lưu dữ liệu</h2>
        <p className="text-sm text-muted-foreground">
          Tải về toàn bộ tộc nhân hai mùa, cây gia phả và các bảng khoa cử, hồi môn, thuế, kinh thương.
        </p>
      </div>
      {q.isPending || q.isFetching ? (
        <p className="text-sm text-muted-foreground">Đang chuẩn bị tệp…</p>
      ) : (
        <>
          <p className="text-sm">
            Mùa 1: {q.data.characters["1"]?.length ?? 0} tộc nhân · Mùa 2: {q.data.characters["2"]?.length ?? 0} tộc nhân · Cây gia phả: {q.data.treeCount} người
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => downloadBlob(q.data.xlsx, `thinh-gia-${day}.xlsx`)}>Tải tệp Excel</Button>
            <Button variant="outline" onClick={() => downloadBlob(q.data.json, `thinh-gia-${day}.json`)}>Tải tệp JSON</Button>
            <Button variant="ghost" onClick={() => void q.refetch()}>Lấy dữ liệu mới nhất</Button>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Tệp Excel để xem và in: mỗi danh sách, mỗi bảng là một trang tính.</li>
            <li>Tệp JSON là bản sao lưu đầy đủ, gồm cả hình ảnh trong các tab và chữ đã sửa trên trang, dùng để chuyển sang nơi khác.</li>
            <li>Ảnh thành viên được lưu dưới dạng đường dẫn, không nằm trong tệp.</li>
          </ul>
        </>
      )}
    </div>
  );
}
