import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import type { Season } from "@/lib/characters";
import { tables, type Extras, type TableKey, type XRow } from "@/lib/extras";
import { EXTRAS_KEY, loadExtras, saveExtras } from "./extras";

export function ExtrasEditor() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: EXTRAS_KEY, staleTime: 30_000, queryFn: loadExtras });
  const [season, setSeason] = useState<Season>(1);
  const [tab, setTab] = useState<TableKey>("K");
  const [draft, setDraft] = useState<Extras | null>(null);

  const save = useMutation({
    mutationFn: (x: Extras) => saveExtras(x),
    onSuccess: (_r, x) => { qc.setQueryData(EXTRAS_KEY, x); setDraft(null); toast.success("Đã lưu bảng"); },
    onError: () => toast.error("Không lưu được, hãy thử lại."),
  });

  if (q.isError)
    return (
      <div className="rounded-xl border bg-card p-6 text-center">
        <p>Không tải được các bảng.</p>
        <Button className="mt-3" variant="outline" onClick={() => void q.refetch()}>Thử lại</Button>
      </div>
    );
  if (q.isPending) return <p className="text-muted-foreground">Đang tải…</p>;

  const data = draft ?? q.data;
  const sx = data[String(season)] ?? {};
  const defs = tables(season);
  const def = defs.find((t) => t.key === tab) ?? defs[0]!;
  const rows = sx[def.key] ?? [];
  const patch = (next: Partial<typeof sx>) => setDraft({ ...data, [String(season)]: { ...sx, ...next } });
  const setRows = (r: XRow[]) => patch({ [def.key]: r });
  const move = (i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= rows.length) return;
    const r = [...rows];
    [r[i], r[j]] = [r[j]!, r[i]!];
    setRows(r);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {([1, 2] as Season[]).map((s) => (
          <Button key={s} variant={season === s ? "default" : "outline"} onClick={() => setSeason(s)}>
            Mùa {s} · Thế Điển {s === 1 ? 7 : 8}
          </Button>
        ))}
        <div className="ml-auto flex gap-2">
          {draft && <Button variant="outline" onClick={() => setDraft(null)}>Bỏ thay đổi</Button>}
          <Button onClick={() => draft && save.mutate(draft)} disabled={!draft || save.isPending}>
            {save.isPending ? "Đang lưu…" : "Lưu các bảng"}
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {defs.map((t) => (
          <Button key={t.key} size="sm" variant={def.key === t.key ? "secondary" : "ghost"} onClick={() => setTab(t.key)}>
            {t.label} ({(sx[t.key] ?? []).length})
          </Button>
        ))}
      </div>
      {draft && <p className="text-sm text-muted-foreground">Có thay đổi chưa lưu. Bấm "Lưu các bảng" để hiện trên trang chính.</p>}

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left">
            <tr>
              {def.cols.map((c) => <th key={c.key} className="p-2">{c.label}</th>)}
              <th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td className="p-4 text-center text-muted-foreground" colSpan={def.cols.length + 1}>Bảng này chưa có dòng nào.</td></tr>
            )}
            {rows.map((r, i) => (
              <tr key={i} className="border-t">
                {def.cols.map((c) => (
                  <td key={c.key} className="p-1">
                    {c.options ? (
                      <select
                        aria-label={`${c.label} dòng ${i + 1}`}
                        className="h-9 min-w-36 rounded-md border bg-background px-2"
                        value={r[c.key] ?? ""}
                        onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, [c.key]: e.target.value } : x)))}
                      >
                        <option value="">—</option>
                        {c.options.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : (
                      <Input
                        aria-label={`${c.label} dòng ${i + 1}`}
                        className="min-w-32"
                        value={r[c.key] ?? ""}
                        onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, [c.key]: e.target.value } : x)))}
                      />
                    )}
                  </td>
                ))}
                <td className="whitespace-nowrap p-1 text-right">
                  <Button size="sm" variant="ghost" aria-label={`Đưa dòng ${i + 1} lên`} onClick={() => move(i, -1)}>↑</Button>
                  <Button size="sm" variant="ghost" aria-label={`Đưa dòng ${i + 1} xuống`} onClick={() => move(i, 1)}>↓</Button>
                  <Button size="sm" variant="ghost" className="text-destructive"
                    onClick={() => { if (confirm("Xoá dòng này?")) setRows(rows.filter((_, k) => k !== i)); }}>Xoá</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button variant="outline" onClick={() => setRows([...rows, {}])}>+ Thêm dòng</Button>

      {def.note && (
        <div className="space-y-1">
          <Label htmlFor="x-note">Ghi chú dưới bảng (mỗi dòng một ý)</Label>
          <Textarea id="x-note" value={(sx[def.note] ?? []).join("\n")}
            onChange={(e) => patch({ [def.note!]: e.target.value.split("\n") })} />
        </div>
      )}
    </div>
  );
}
