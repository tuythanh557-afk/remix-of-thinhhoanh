import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { FIELDS, cleanData, type CharData, type Season } from "@/lib/characters";
import type { Json } from "@/integrations/supabase/types";
import { TreeEditor } from "@/components/admin/TreeEditor";
import { GalleryEditor } from "@/components/admin/GalleryEditor";
import { TextEditor } from "@/components/admin/TextEditor";
import { PasswordDialog } from "@/components/admin/PasswordDialog";
import { ExtrasEditor } from "@/components/admin/ExtrasEditor";
import { BackupPanel } from "@/components/admin/BackupPanel";
import { EXTRAS_KEY, loadExtras, saveExtras } from "@/components/admin/extras";
import { loadContent, saveContent } from "@/components/admin/content";
import { removePhotos } from "@/components/admin/photos";
import { dropPerson, type TreeModel } from "@/lib/tree";
import { applyPerson, readPerson, EMPTY_PERSON, EXAM_OPTIONS, PAID, type PersonExtras } from "@/lib/extras";

export const Route = createFileRoute("/_authenticated/quan-tri")({
  head: () => ({
    meta: [
      { title: "Quản trị nhân vật – Thịnh Gia" },
      { name: "description", content: "Thêm, sửa, xoá nhân vật Thịnh Gia." },
      { property: "og:title", content: "Quản trị nhân vật – Thịnh Gia" },
      { property: "og:description", content: "Thêm, sửa, xoá nhân vật Thịnh Gia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  pendingComponent: () => (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <p className="text-sm text-muted-foreground">Đang mở trang quản trị…</p>
    </div>
  ),
  component: AdminPage,
});

type Row = { id: string; season: number; sort: number; data: CharData };
type Edit = { id: string | null; data: CharData; px: PersonExtras; oldOc: string };
const PX_FIELDS: { key: keyof PersonExtras; label: string }[] = [
  { key: "ach", label: "Thành tích khoa cử" },
  { key: "dow", label: "Của hồi môn" },
  { key: "fund", label: "Quỹ gia tộc" },
  { key: "tax", label: "Thuế" },
];

function useIsAdmin(userId: string) {
  return useQuery({
    queryKey: ["is-admin", userId],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
  });
}

function AdminPage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const admin = useIsAdmin(user.id);
  const [season, setSeason] = useState<Season>(1);
  const [q, setQ] = useState("");
  const [section, setSection] = useState<"nv" | "bang" | "cay" | "anh" | "chu" | "luu">("nv");
  const [pwOpen, setPwOpen] = useState(false);
  const [edit, setEdit] = useState<Edit | null>(null);
  const extras = useQuery({ queryKey: EXTRAS_KEY, staleTime: 30_000, queryFn: loadExtras });
  const openEdit = (id: string | null, data: CharData) => {
    const oc = String(data["oc"] ?? "");
    const sx = extras.data?.[String(season)];
    setEdit({ id, data, oldOc: oc, px: sx && oc ? readPerson(sx, oc, String(data["pos"] ?? "")) : EMPTY_PERSON });
  };

  const rows = useQuery({
    queryKey: ["characters", season],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("characters").select("*").eq("season", season).order("sort");
      if (error) throw error;
      return (data ?? []) as unknown as Row[];
    },
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["characters", season] });

  const save = useMutation({
    mutationFn: async (e: Edit) => {
      const data = cleanData(e.data) as NonNullable<Json>;
      if (extras.data) {
        const sx = extras.data[String(season)] ?? {};
        const next = applyPerson(sx, season, e.oldOc, e.data, e.px);
        if (JSON.stringify(next) !== JSON.stringify(sx)) {
          const all = { ...extras.data, [String(season)]: next };
          await saveExtras(all);
          qc.setQueryData(EXTRAS_KEY, all);
        }
      }
      if (e.id) {
        const { error } = await supabase.from("characters").update({ data, updated_at: new Date().toISOString() }).eq("id", e.id);
        if (error) throw error;
      } else {
        const max = Math.max(0, ...(rows.data ?? []).map((r) => r.sort));
        const { error } = await supabase.from("characters").insert({ season, sort: max + 1, data });
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Đã lưu"); setEdit(null); refresh(); },
    onError: () => toast.error("Không lưu được, hãy thử lại."),
  });

  const del = useMutation({
    mutationFn: async (row: Row) => {
      const { error } = await supabase.from("characters").delete().eq("id", row.id);
      if (error) throw error;
      const oc = String(row.data["oc"] ?? "").trim();
      if (!oc) return "Đã xoá";
      // Someone still listed under the same name in the other season stays in the tree.
      const other = await supabase.from("characters").select("id").neq("season", row.season).eq("data->>oc", oc).limit(1);
      if (other.error) throw other.error;
      if (other.data.length) return "Đã xoá khỏi danh sách (vẫn còn ở mùa kia nên giữ trong cây)";
      const model = await loadContent<TreeModel>("tree");
      if (!model?.root) return "Đã xoá";
      const res = dropPerson(model.root, oc);
      if (res.changed) {
        await saveContent("tree", { ...model, root: res.root });
        void removePhotos(res.removed.map((n) => n.photoPath));
        await qc.invalidateQueries({ queryKey: ["content", "tree"] });
      }
      if (res.kept) return `Đã xoá khỏi danh sách. Trong cây còn ${res.kept} người thuộc nhánh dưới nên vẫn giữ tên này; muốn gỡ cả nhánh hãy xoá ở mục Cây gia phả.`;
      return res.changed ? "Đã xoá khỏi danh sách và cây gia phả" : "Đã xoá";
    },
    onSuccess: (msg) => { toast.success(msg); refresh(); },
    onError: () => { toast.error("Không xoá được trọn vẹn, hãy kiểm tra lại danh sách và cây."); refresh(); },
  });

  const importOriginal = useMutation({
    mutationFn: async () => {
      const res = await fetch("/nhan-vat-goc.json");
      const all = (await res.json()) as Record<string, CharData[]>;
      const list = all[String(season)] ?? [];
      const { error } = await supabase.from("characters").insert(list.map((data, i) => ({ season, sort: i + 1, data: data as NonNullable<Json> })));
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Đã nạp danh sách gốc"); refresh(); },
    onError: () => toast.error("Không nạp được danh sách gốc."),
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (admin.isPending) return <p className="p-8 text-muted-foreground">Đang tải trang quản trị…</p>;
  if (admin.isError)
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="text-xl font-semibold">Không kiểm tra được quyền quản trị</h1>
        <p className="mt-2 text-sm text-muted-foreground">Kết nối tạm gián đoạn, vui lòng thử lại.</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button onClick={() => void admin.refetch()}>Thử lại</Button>
          <Button variant="outline" asChild><Link to="/">Về trang chính</Link></Button>
        </div>
      </div>
    );
  if (!admin.data)
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="text-xl font-semibold">Tài khoản này chưa có quyền quản trị</h1>
        <p className="mt-2 text-sm text-muted-foreground">Chỉ quản trị viên mới sửa được nhân vật.</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="outline" onClick={signOut}>Đăng xuất</Button>
          <Button asChild><Link to="/">Về trang chính</Link></Button>
        </div>
      </div>
    );

  const list = (rows.data ?? []).filter((r) =>
    !q || JSON.stringify(r.data).toLocaleLowerCase("vi").includes(q.toLocaleLowerCase("vi")),
  );

  return (
    <div className="min-h-screen bg-background">
      <Toaster />
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <h1 className="text-xl font-semibold text-primary">盛家 · Quản trị</h1>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setPwOpen(true)}>Đổi mật khẩu</Button>
            <Button variant="outline" asChild><Link to="/">Xem trang chính</Link></Button>
            <Button variant="ghost" onClick={signOut}>Đăng xuất</Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
        <nav className="flex flex-wrap gap-2 border-b pb-3" aria-label="Mục quản trị">
          {([["nv", "Tộc nhân theo mùa"], ["bang", "Khoa cử · Tài chính · Kinh thương"], ["cay", "Cây gia phả & ảnh"], ["anh", "Hình ảnh trong các tab"], ["chu", "Chữ trên trang"], ["luu", "Sao lưu"]] as const).map(([k, l]) => (
            <Button key={k} variant={section === k ? "default" : "ghost"} onClick={() => setSection(k)}>{l}</Button>
          ))}
        </nav>
        {section === "cay" && <TreeEditor />}
        {section === "bang" && <ExtrasEditor />}
        {section === "luu" && <BackupPanel />}
        {section === "chu" && <TextEditor />}
        {section === "anh" && <GalleryEditor />}
        {section === "nv" && (<>
        <div className="flex flex-wrap items-center gap-2">
          {([1, 2] as Season[]).map((s) => (
            <Button key={s} variant={season === s ? "default" : "outline"} onClick={() => setSeason(s)}>
              Mùa {s} · Thế Điển {s === 1 ? 7 : 8}
            </Button>
          ))}
          <Input className="max-w-xs" placeholder="Tìm tên, vị trí…" value={q} onChange={(e) => setQ(e.target.value)} />
          {(rows.data?.length ?? 0) > 0 && (
            <Button className="ml-auto" onClick={() => openEdit(null, {})}>+ Thêm nhân vật</Button>
          )}
        </div>

        {rows.isError ? (
          <div className="rounded-xl border bg-card p-6 text-center">
            <p>Không tải được danh sách nhân vật.</p>
            <Button className="mt-3" variant="outline" onClick={() => void rows.refetch()}>Thử lại</Button>
          </div>
        ) : rows.isPending ? (
          <p className="text-muted-foreground">Đang tải…</p>
        ) : rows.data && rows.data.length === 0 ? (
          <div className="rounded-xl border bg-card p-6 text-center">
            <p>Mùa {season} chưa có nhân vật nào được lưu, trang chính đang hiện danh sách gốc từ file.</p>
            <Button className="mt-3" onClick={() => importOriginal.mutate()} disabled={importOriginal.isPending}>
              Nạp danh sách gốc để bắt đầu sửa
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="p-2">Tên OC</th><th className="p-2">Người đảm nhận</th><th className="p-2">Vị trí</th>
                  <th className="p-2">{season === 1 ? "Viện" : "Phòng"}</th><th className="p-2" />
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-2 font-medium">{r.data["oc"] ?? (r.data["v"] ? "(Vị trí trống)" : "—")}</td>
                    <td className="p-2">{r.data["who"] ?? ""}</td>
                    <td className="p-2">{r.data["pos"] ?? ""}</td>
                    <td className="p-2">{r.data[season === 1 ? "vien" : "ph"] ?? ""}</td>
                    <td className="whitespace-nowrap p-2 text-right">
                      <Button size="sm" variant="outline" onClick={() => openEdit(r.id, { ...r.data })}>Sửa</Button>{" "}
                      <Button size="sm" variant="ghost" className="text-destructive"
                        onClick={() => { if (confirm(`Xoá ${r.data["oc"] ?? "nhân vật này"} khỏi danh sách và cây gia phả?`)) del.mutate(r); }}>Xoá</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </>)}
      </main>
      <PasswordDialog open={pwOpen} onOpenChange={setPwOpen} />

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{edit?.id ? "Sửa nhân vật" : "Thêm nhân vật"} · Mùa {season}</DialogTitle></DialogHeader>
          {edit && (
            <div className="grid gap-3 sm:grid-cols-2">
              {FIELDS[season].map((f) => (
                <div key={f.key} className={f.long ? "space-y-1 sm:col-span-2" : "space-y-1"}>
                  <Label htmlFor={`f-${f.key}`}>{f.label}</Label>
                  {f.long ? (
                    <Textarea id={`f-${f.key}`} value={String(edit.data[f.key] ?? "")}
                      onChange={(e) => setEdit({ ...edit, data: { ...edit.data, [f.key]: e.target.value } })} />
                  ) : (
                    <Input id={`f-${f.key}`} value={String(edit.data[f.key] ?? "")}
                      onChange={(e) => setEdit({ ...edit, data: { ...edit.data, [f.key]: e.target.value } })} />
                  )}
                </div>
              ))}
              <p className="border-t pt-3 text-sm font-medium sm:col-span-2">Khoa cử và tài chính</p>
              <div className="space-y-1">
                <Label htmlFor="px-exam">Khảo thí</Label>
                <select id="px-exam" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={edit.px.exam}
                  onChange={(e) => setEdit({ ...edit, px: { ...edit.px, exam: e.target.value } })}>
                  <option value="">Không có trong danh sách</option>
                  {EXAM_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              {PX_FIELDS.map((f) => (
                <div key={f.key} className="space-y-1">
                  <Label htmlFor={`px-${f.key}`}>{f.label}</Label>
                  <Input id={`px-${f.key}`} value={edit.px[f.key]}
                    onChange={(e) => setEdit({ ...edit, px: { ...edit.px, [f.key]: e.target.value } })} />
                </div>
              ))}
              {([["dowPaid", "Đã chuyển tiền hồi môn"], ["taxPaid", "Đã chuyển tiền thuế"]] as const).map(([k, l]) => (
                <label key={k} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={!!edit.px[k]}
                    onCheckedChange={(c) => setEdit({ ...edit, px: { ...edit.px, [k]: c ? PAID : "" } })} />
                  {l}
                </label>
              ))}
              {season === 2 && (
                <label className="flex items-center gap-2 text-sm sm:col-span-2">
                  <Checkbox checked={!!edit.data["v"]}
                    onCheckedChange={(c) => {
                      const { v: _v, ...rest } = edit.data;
                      setEdit({ ...edit, data: c ? { ...rest, v: 1 } : rest });
                    }} />
                  Vị trí trống (chưa có người nhận)
                </label>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdit(null)}>Huỷ</Button>
            <Button onClick={() => edit && save.mutate(edit)} disabled={save.isPending}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
