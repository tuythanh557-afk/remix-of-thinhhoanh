import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { loadContent, saveContent } from "./content";
import { removePhotos, uploadPhoto } from "./photos";

type Item = { src: string; path?: string; name: string; sub?: string; alt?: string; rows?: [string, string][] };
type Galleries = Record<string, Item[]>;

const GALS = [
  { id: "m1gal", label: "Mùa 1 · Kim bảng khoa cử" },
  { id: "m1vt", label: "Mùa 1 · Vận tuế đồ cổ (thẻ nhân vật)" },
  { id: "m2gal", label: "Mùa 2 · Bảng vàng khoa cử" },
] as const;

type Edit = { gal: string; index: number | null; item: Item; oldPath?: string };

export function GalleryEditor() {
  const qc = useQueryClient();
  const key = ["content", "gallery"];
  const q = useQuery({ queryKey: key, staleTime: 30_000, queryFn: () => loadContent<Galleries>("gallery") });
  const [gal, setGal] = useState<string>("m1gal");
  const [edit, setEdit] = useState<Edit | null>(null);
  const [uploading, setUploading] = useState(false);

  const save = useMutation({
    mutationFn: (g: Galleries) => saveContent("gallery", g),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: () => toast.error("Không lưu được hình ảnh."),
  });
  const importOriginal = useMutation({
    mutationFn: async () => saveContent("gallery", await (await fetch("/thu-vien-goc.json")).json()),
    onSuccess: () => { toast.success("Đã nạp ảnh gốc"); void qc.invalidateQueries({ queryKey: key }); },
    onError: () => toast.error("Không nạp được ảnh gốc."),
  });

  if (q.isError)
    return (
      <div className="rounded-xl border bg-card p-6 text-center">
        <p>Không tải được hình ảnh.</p>
        <Button className="mt-3" variant="outline" onClick={() => void q.refetch()}>Thử lại</Button>
      </div>
    );
  if (q.isPending) return <p className="text-muted-foreground">Đang tải…</p>;
  if (!q.data)
    return (
      <div className="rounded-xl border bg-card p-6 text-center">
        <p>Hình ảnh chưa được lưu để sửa, trang chính đang hiện ảnh gốc.</p>
        <Button className="mt-3" onClick={() => importOriginal.mutate()} disabled={importOriginal.isPending}>Nạp ảnh gốc để bắt đầu sửa</Button>
      </div>
    );

  const data = q.data;
  const list = data[gal] ?? [];
  const isCard = gal === "m1vt";

  function commit(next: Item[], msg: string) {
    const g = { ...data, [gal]: next };
    qc.setQueryData(key, g);
    save.mutate(g, { onSuccess: () => toast.success(msg) });
  }

  function move(i: number, d: number) {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const n = [...list];
    [n[i], n[j]] = [n[j]!, n[i]!];
    commit(n, "Đã đổi thứ tự");
  }

  function del(i: number) {
    const it = list[i]!;
    if (!confirm(`Xoá ảnh của ${it.name || "mục này"}?`)) return;
    void removePhotos([it.path]);
    commit(list.filter((_, j) => j !== i), "Đã xoá ảnh");
  }

  async function pick(file: File) {
    if (!edit) return;
    setUploading(true);
    try {
      const r = await uploadPhoto(file, 1600);
      if (edit.item.path !== edit.oldPath) void removePhotos([edit.item.path]);
      setEdit({ ...edit, item: { ...edit.item, src: r.url, path: r.path } });
    } catch {
      toast.error("Không tải ảnh lên được.");
    } finally {
      setUploading(false);
    }
  }

  function close() {
    if (edit && edit.item.path !== edit.oldPath) void removePhotos([edit.item.path]);
    setEdit(null);
  }

  function submit() {
    if (!edit) return;
    const it: Item = { ...edit.item, name: edit.item.name.trim(), sub: edit.item.sub?.trim() ?? "" };
    if (!it.src) { toast.error("Hãy chọn ảnh từ máy."); return; }
    if (!it.name) { toast.error("Hãy nhập tên tộc nhân."); return; }
    it.alt = [it.name, it.sub].filter(Boolean).join(" – ");
    if (it.rows) it.rows = it.rows.filter((r) => r[0].trim());
    if (!it.path) delete it.path;
    const n = [...list];
    if (edit.index === null) n.push(it); else n[edit.index] = it;
    if (edit.oldPath && edit.oldPath !== it.path) void removePhotos([edit.oldPath]);
    commit(n, edit.index === null ? "Đã thêm ảnh" : "Đã lưu");
    setEdit(null);
  }

  const it = edit?.item;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {GALS.map((g) => (
          <Button key={g.id} variant={gal === g.id ? "default" : "outline"} onClick={() => setGal(g.id)}>{g.label}</Button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={() => setEdit({ gal, index: null, item: { src: "", name: "", sub: "", ...(isCard ? { rows: [["Tuế", ""], ["Thân phận", ""], ["Ngụ", ""]] } : {}) } })}>+ Thêm ảnh tộc nhân</Button>
        <span className="text-sm text-muted-foreground">{list.length} ảnh</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((x, i) => (
          <div key={`${x.src}-${i}`} className="overflow-hidden rounded-xl border bg-card">
            <img src={x.src} alt={x.alt ?? x.name} className="h-48 w-full bg-muted object-contain" />
            <div className="space-y-2 p-3">
              <div className="min-w-0"><div className="truncate font-medium">{x.name}</div>
                <div className="truncate text-xs text-muted-foreground">{x.sub}</div></div>
              <div className="flex flex-wrap gap-1">
                <Button size="sm" variant="outline" onClick={() => setEdit({ gal, index: i, item: structuredClone(x), ...(x.path ? { oldPath: x.path } : {}) })}>Sửa</Button>
                <Button size="sm" variant="ghost" aria-label="Lên trước" disabled={i === 0} onClick={() => move(i, -1)}>↑</Button>
                <Button size="sm" variant="ghost" aria-label="Xuống sau" disabled={i === list.length - 1} onClick={() => move(i, 1)}>↓</Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => del(i)}>Xoá</Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={!!edit} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>{edit?.index === null ? "Thêm ảnh tộc nhân" : "Sửa ảnh tộc nhân"}</DialogTitle></DialogHeader>
          {edit && it && (
            <div className="space-y-3">
              {it.src ? <img src={it.src} alt="" className="max-h-64 w-full rounded-lg bg-muted object-contain" /> :
                <div className="flex h-32 items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">Chưa có ảnh</div>}
              <div className="space-y-1">
                <Label htmlFor="g-file">{it.src ? "Đổi ảnh (chọn từ máy)" : "Chọn ảnh từ máy"}</Label>
                <Input id="g-file" type="file" accept="image/*" disabled={uploading}
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) void pick(f); e.target.value = ""; }} />
                {uploading && <p className="text-xs text-muted-foreground">Đang tải ảnh…</p>}
              </div>
              <div className="space-y-1"><Label htmlFor="g-name">Tên tộc nhân</Label>
                <Input id="g-name" value={it.name} onChange={(e) => setEdit({ ...edit, item: { ...it, name: e.target.value } })} /></div>
              <div className="space-y-1"><Label htmlFor="g-sub">{isCard ? "Danh hiệu" : "Bảng · thứ hạng"}</Label>
                <Input id="g-sub" value={it.sub ?? ""} onChange={(e) => setEdit({ ...edit, item: { ...it, sub: e.target.value } })} /></div>
              {isCard && (
                <div className="space-y-2">
                  <Label>Thông tin trên thẻ</Label>
                  {(it.rows ?? []).map((r, i) => (
                    <div key={i} className="grid grid-cols-[8rem_minmax(0,1fr)_auto] gap-2">
                      <Input aria-label="Mục" value={r[0]} onChange={(e) => { const rows = [...(it.rows ?? [])]; rows[i] = [e.target.value, r[1]]; setEdit({ ...edit, item: { ...it, rows } }); }} />
                      <Input aria-label="Nội dung" value={r[1]} onChange={(e) => { const rows = [...(it.rows ?? [])]; rows[i] = [r[0], e.target.value]; setEdit({ ...edit, item: { ...it, rows } }); }} />
                      <Button size="sm" variant="ghost" onClick={() => setEdit({ ...edit, item: { ...it, rows: (it.rows ?? []).filter((_, j) => j !== i) } })}>Bỏ</Button>
                    </div>
                  ))}
                  <Button size="sm" variant="outline" onClick={() => setEdit({ ...edit, item: { ...it, rows: [...(it.rows ?? []), ["", ""]] } })}>+ Thêm dòng</Button>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={close}>Huỷ</Button>
            <Button onClick={submit} disabled={uploading || save.isPending}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
