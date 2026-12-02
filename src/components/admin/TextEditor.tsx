import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { loadContent, saveContent } from "./content";

type Texts = Record<string, string>;
type EditWin = Window & { __tgEdit?: (on: boolean) => void; __tgCollect?: () => Texts };

export function TextEditor() {
  const qc = useQueryClient();
  const frame = useRef<HTMLIFrameElement>(null);
  const [on, setOn] = useState(false);
  const [key, setKey] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const texts = useQuery({
    queryKey: ["content", "texts"],
    staleTime: 30_000,
    queryFn: async () => (await loadContent<Texts>("texts")) ?? {},
  });

  const save = useMutation({
    mutationFn: saveContent.bind(null, "texts"),
    onSuccess: () => { toast.success("Đã lưu chữ trên trang"); qc.invalidateQueries({ queryKey: ["content", "texts"] }); setOn(false); setKey((k) => k + 1); },
    onError: () => toast.error("Không lưu được, hãy thử lại."),
  });

  const win = () => frame.current?.contentWindow as EditWin | null | undefined;

  function toggle() {
    const w = win();
    if (!w?.__tgEdit) { toast.error("Trang chưa tải xong, đợi một chút rồi thử lại."); return; }
    w.__tgEdit(!on);
    setOn(!on);
  }

  function collect() {
    const changes = win()?.__tgCollect?.() ?? {};
    const n = Object.keys(changes).length;
    if (!n) { toast("Chưa có chữ nào được sửa."); return; }
    save.mutate({ ...(texts.data ?? {}), ...changes });
  }

  const entries = Object.entries(texts.data ?? {});

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 text-sm">
        <p>Bấm <b>Bật sửa chữ</b>, rồi bấm thẳng vào bất kỳ dòng chữ nào trên trang bên dưới để gõ lại. Chữ trên nút hoặc tab: bấm đúp để sửa. Xong thì bấm <b>Lưu thay đổi</b>.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant={on ? "secondary" : "default"} disabled={!loaded} onClick={toggle}>
            {!loaded ? "Đang tải trang…" : on ? "Tắt sửa chữ" : "Bật sửa chữ"}
          </Button>
          <Button onClick={collect} disabled={!on || save.isPending}>Lưu thay đổi</Button>
          <Button variant="outline" onClick={() => { setOn(false); setLoaded(false); setKey((k) => k + 1); }}>Bỏ thay đổi chưa lưu</Button>
        </div>
      </div>
      <div className="relative">
        {!loaded && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl border bg-background/80">
            <p className="text-sm text-muted-foreground">Đang tải trang chính…</p>
          </div>
        )}
        <iframe
          key={key}
          ref={frame}
          src="/thinh-gia.html#gioi-thieu"
          title="Trang chính để sửa chữ"
          onLoad={() => setLoaded(true)}
          className="h-[75vh] w-full rounded-xl border bg-white"
        />
      </div>
      <div className="rounded-xl border bg-card p-4">
        <h2 className="font-semibold">Chữ đã thay ({entries.length})</h2>
        {entries.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Chưa sửa chữ nào.</p> : (
          <ul className="mt-2 space-y-2 text-sm">
            {entries.map(([from, to]) => (
              <li key={from} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center">
                <span className="min-w-0 truncate text-muted-foreground" title={from}>{from}</span>
                <Input defaultValue={to} onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v && v !== to) save.mutate({ ...(texts.data ?? {}), [from]: v });
                }} />
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => {
                  const { [from]: _x, ...rest } = texts.data ?? {};
                  save.mutate(rest);
                }}>Khôi phục chữ gốc</Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
