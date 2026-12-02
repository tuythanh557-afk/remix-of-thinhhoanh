import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { loadContent, saveContent } from "./content";
import { branchIds, findParent, removeNode, saveNode, walk, type TreeModel, type TreeNode } from "@/lib/tree";

const BUCKET = "anh-thanh-vien";
const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const s = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("resize"))), "image/jpeg", 0.85));
}

async function removePhotos(paths: string[]) {
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
}

type Edit = { node: TreeNode; parentId: string | null; isNew: boolean; oldPhotoPath?: string };

export function TreeEditor() {
  const qc = useQueryClient();
  const tree = useQuery({
    queryKey: ["content", "tree"],
    staleTime: 30_000,
    queryFn: () => loadContent<TreeModel>("tree"),
  });
  const [edit, setEdit] = useState<Edit | null>(null);
  const [uploading, setUploading] = useState(false);
  const [q, setQ] = useState("");

  const save = useMutation({
    mutationFn: (m: TreeModel) => saveContent("tree", m),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["content", "tree"] }),
    onError: () => toast.error("Không lưu được cây gia phả."),
  });

  const importOriginal = useMutation({
    mutationFn: async () => {
      const m = (await (await fetch("/cay-goc.json")).json()) as TreeModel;
      await saveContent("tree", m);
    },
    onSuccess: () => { toast.success("Đã nạp cây gốc"); qc.invalidateQueries({ queryKey: ["content", "tree"] }); },
    onError: () => toast.error("Không nạp được cây gốc."),
  });

  if (tree.isError)
    return (
      <div className="rounded-xl border bg-card p-6 text-center">
        <p>Không tải được dữ liệu cây gia phả.</p>
        <Button className="mt-3" variant="outline" onClick={() => void tree.refetch()}>Thử lại</Button>
      </div>
    );
  if (tree.isPending) return <p className="text-muted-foreground">Đang tải…</p>;
  if (!tree.data?.root)
    return (
      <div className="rounded-xl border bg-card p-6 text-center">
        <p>Cây gia phả chưa được lưu để sửa, trang chính đang hiện cây gốc từ file.</p>
        <Button className="mt-3" onClick={() => importOriginal.mutate()} disabled={importOriginal.isPending}>Nạp cây gốc để bắt đầu sửa</Button>
      </div>
    );

  const model = tree.data;
  const rows: { n: TreeNode; d: number }[] = [];
  walk(model.root, (n, d) => rows.push({ n, d }));
  const ql = q.toLocaleLowerCase("vi");
  const shown = q ? rows.filter((r) => r.n.name.toLocaleLowerCase("vi").includes(ql)) : rows;

  function commit(root: TreeNode, msg: string) {
    const m = { ...model, root };
    qc.setQueryData(["content", "tree"], m);
    save.mutate(m, { onSuccess: () => toast.success(msg) });
  }

  function del(n: TreeNode) {
    const ids = branchIds(n);
    const extra = ids.size - 1;
    if (!confirm(`Xoá ${n.name}${extra ? ` và ${extra} người thuộc nhánh dưới` : ""} khỏi cây?`)) return;
    const r = structuredClone(model.root);
    const removed = removeNode(r, n.id);
    const paths: string[] = [];
    if (removed) walk(removed, (x) => { if (x.photoPath) paths.push(x.photoPath); });
    void removePhotos(paths);
    commit(r, "Đã xoá khỏi cây");
  }

  async function upload(file: File) {
    if (!edit) return;
    setUploading(true);
    try {
      const blob = await shrink(file);
      const path = `${crypto.randomUUID()}.jpg`;
      const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      const s = await supabase.storage.from(BUCKET).createSignedUrl(path, TEN_YEARS);
      if (s.error) throw s.error;
      if (edit.node.photoPath && edit.node.photoPath !== edit.oldPhotoPath) void removePhotos([edit.node.photoPath]);
      setEdit({ ...edit, node: { ...edit.node, photo: s.data.signedUrl, photoPath: path } });
    } catch {
      toast.error("Không tải ảnh lên được.");
    } finally {
      setUploading(false);
    }
  }

  function submit() {
    if (!edit) return;
    const node = { ...edit.node, name: edit.node.name.trim() };
    if (!node.name) { toast.error("Hãy nhập tên."); return; }
    node.partners = node.partners.filter((p) => p.name.trim()).map((p) => ({ ...p, name: p.name.trim() }));
    if (!node.photo) { delete node.photo; delete node.photoPath; }
    for (const k of ["pos", "info"] as const) {
      const v = node[k]?.trim();
      if (v) node[k] = v; else delete node[k];
    }
    try {
      const r = saveNode(model.root, node, edit.parentId);
      if (edit.oldPhotoPath && edit.oldPhotoPath !== node.photoPath) void removePhotos([edit.oldPhotoPath]);
      commit(r, edit.isNew ? "Đã thêm vào cây" : "Đã lưu");
      setEdit(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không lưu được.");
    }
  }

  function close() {
    if (edit?.node.photoPath && edit.node.photoPath !== edit.oldPhotoPath) void removePhotos([edit.node.photoPath]);
    setEdit(null);
  }

  const blocked = edit && !edit.isNew ? branchIds(edit.node) : new Set<string>();
  const isRoot = edit?.node.id === model.root.id;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input className="max-w-xs" placeholder="Tìm tên trong cây…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button onClick={() => setEdit({ node: { id: crypto.randomUUID(), name: "", seasons: [1, 2], partners: [], children: [], profiles: [], note: "" }, parentId: model.root.id, isNew: true })}>+ Thêm người</Button>
        <span className="text-sm text-muted-foreground">{rows.length} người trong cây</span>
      </div>
      <div className="rounded-xl border bg-card">
        {shown.map(({ n, d }) => (
          <div key={n.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t px-3 py-2 first:border-t-0">
            <div className="flex min-w-0 items-center gap-2" style={{ paddingLeft: q ? 0 : d * 18 }}>
              {n.photo ? <img src={n.photo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" /> :
                <span className="h-9 w-9 shrink-0 rounded-full bg-muted" />}
              <div className="min-w-0">
                <div className="truncate font-medium">{n.name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {n.generation ? `Đời ${n.generation}` : ""}{n.pos ? ` · ${n.pos}` : ""}{n.partners.length ? ` · ${n.partners.map((p) => p.name).join(", ")}` : ""}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button size="sm" variant="outline" onClick={() => setEdit({ node: structuredClone({ ...n, children: [] }), parentId: findParent(model.root, n.id)?.id ?? null, isNew: false, ...(n.photoPath ? { oldPhotoPath: n.photoPath } : {}) })}>Sửa</Button>
              <Button size="sm" variant="outline" onClick={() => setEdit({ node: { id: `${crypto.randomUUID()}`, name: "", generation: (n.generation ?? 0) + 1, seasons: n.seasons.length ? [...n.seasons] : [1, 2], partners: [], children: [], profiles: [], note: "" }, parentId: n.id, isNew: true })}>+ Con</Button>
              {n.id !== model.root.id && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => del(n)}>Xoá</Button>}
            </div>
          </div>
        ))}
      </div>

      <Dialog open={!!edit} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>{edit?.isNew ? "Thêm người vào cây" : "Sửa người trong cây"}</DialogTitle></DialogHeader>
          {edit && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                {edit.node.photo ? <img src={edit.node.photo} alt="" className="h-28 w-20 rounded-lg object-cover" /> :
                  <div className="flex h-28 w-20 items-center justify-center rounded-lg bg-muted text-xs text-muted-foreground">Chưa có ảnh</div>}
                <div className="space-y-2">
                  <Label htmlFor="t-photo" className="block">{edit.node.photo ? "Đổi ảnh" : "Thêm ảnh"}</Label>
                  <Input id="t-photo" type="file" accept="image/*" disabled={uploading}
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
                  {uploading && <p className="text-xs text-muted-foreground">Đang tải ảnh…</p>}
                  {edit.node.photo && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => {
                    if (edit.node.photoPath && edit.node.photoPath !== edit.oldPhotoPath) void removePhotos([edit.node.photoPath]);
                    const { photo: _p, photoPath: _pp, ...rest } = edit.node;
                    setEdit({ ...edit, node: rest as TreeNode });
                  }}>Xoá ảnh</Button>}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1"><Label htmlFor="t-name">Tên</Label>
                  <Input id="t-name" value={edit.node.name} onChange={(e) => setEdit({ ...edit, node: { ...edit.node, name: e.target.value } })} /></div>
                <div className="space-y-1"><Label htmlFor="t-gen">Đời</Label>
                  <Input id="t-gen" type="number" min={1} value={edit.node.generation ?? ""} onChange={(e) => {
                    const { generation: _g, ...rest } = edit.node;
                    const v = parseInt(e.target.value, 10);
                    setEdit({ ...edit, node: Number.isFinite(v) ? { ...rest, generation: v } : (rest as TreeNode) });
                  }} /></div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1"><Label htmlFor="t-pos">Vị trí (hiện trên thẻ)</Label>
                  <Input id="t-pos" placeholder="Ví dụ: Tam Cô Nương" value={edit.node.pos ?? ""} onChange={(e) => setEdit({ ...edit, node: { ...edit.node, pos: e.target.value } })} /></div>
                <div className="space-y-1"><Label htmlFor="t-info">Chức vụ</Label>
                  <Input id="t-info" placeholder="Ví dụ: Hàn Lâm Viện Học Sĩ" value={edit.node.info ?? ""} onChange={(e) => setEdit({ ...edit, node: { ...edit.node, info: e.target.value } })} /></div>
              </div>
              {!isRoot && (
                <div className="space-y-1"><Label htmlFor="t-parent">Cha / thuộc nhánh của</Label>
                  <select id="t-parent" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={edit.parentId ?? ""}
                    onChange={(e) => setEdit({ ...edit, parentId: e.target.value })}>
                    {rows.filter((r) => !blocked.has(r.n.id)).map((r) => (
                      <option key={r.n.id} value={r.n.id}>{"— ".repeat(r.d)}{r.n.name}</option>
                    ))}
                  </select></div>
              )}
              <div className="flex gap-4 text-sm">
                <span>Xuất hiện ở:</span>
                {[1, 2].map((s) => (
                  <label key={s} className="flex items-center gap-1">
                    <Checkbox checked={edit.node.seasons.includes(s)} onCheckedChange={(c) => setEdit({ ...edit, node: { ...edit.node,
                      seasons: c ? [...edit.node.seasons, s].sort() : edit.node.seasons.filter((x) => x !== s) } })} />Mùa {s}
                  </label>
                ))}
              </div>
              <div className="space-y-2">
                <Label>Phối ngẫu</Label>
                {edit.node.partners.map((p, i) => (
                  <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2">
                    <Input aria-label="Tên phối ngẫu" value={p.name} onChange={(e) => {
                      const ps = [...edit.node.partners]; ps[i] = { ...p, name: e.target.value }; setEdit({ ...edit, node: { ...edit.node, partners: ps } });
                    }} />
                    <select aria-label="Mùa" className="h-9 rounded-md border bg-background px-2 text-sm" value={p.season} onChange={(e) => {
                      const ps = [...edit.node.partners]; ps[i] = { ...p, season: Number(e.target.value) }; setEdit({ ...edit, node: { ...edit.node, partners: ps } });
                    }}><option value={1}>Mùa 1</option><option value={2}>Mùa 2</option></select>
                    <Button size="sm" variant="ghost" onClick={() => setEdit({ ...edit, node: { ...edit.node, partners: edit.node.partners.filter((_, j) => j !== i) } })}>Bỏ</Button>
                  </div>
                ))}
                <Button size="sm" variant="outline" onClick={() => setEdit({ ...edit, node: { ...edit.node, partners: [...edit.node.partners, { name: "", season: 2 }] } })}>+ Thêm phối ngẫu</Button>
              </div>
              <div className="space-y-1"><Label htmlFor="t-note">Ghi chú</Label>
                <Textarea id="t-note" value={edit.node.note ?? ""} onChange={(e) => setEdit({ ...edit, node: { ...edit.node, note: e.target.value } })} /></div>
              <p className="text-xs text-muted-foreground">Nếu người này có trong danh sách tộc nhân (cùng tên OC) thì vị trí, chức vụ, tuổi… lấy theo danh sách đó; hai ô Vị trí và Chức vụ ở đây dùng cho người chưa có trong danh sách.</p>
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
