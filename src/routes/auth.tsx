import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Đăng nhập quản trị – Thịnh Gia" },
      { name: "description", content: "Đăng nhập để quản lý nhân vật Thịnh Gia." },
      { property: "og:title", content: "Đăng nhập quản trị – Thịnh Gia" },
      { property: "og:description", content: "Đăng nhập để quản lý nhân vật Thịnh Gia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg("Sai email hoặc mật khẩu, hoặc email chưa được xác nhận.");
      navigate({ to: "/quan-tri" });
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/quan-tri` },
      });
      setBusy(false);
      if (error) return setMsg("Không tạo được tài khoản: " + error.message);
      setMsg("Đã gửi email xác nhận. Hãy mở email và bấm vào đường dẫn để kích hoạt tài khoản.");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border bg-card p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-semibold text-primary">盛家 · Quản trị</h1>
          <p className="text-sm text-muted-foreground">
            {mode === "in" ? "Đăng nhập để sửa thông tin nhân vật." : "Tạo tài khoản quản trị."}
          </p>
        </div>
        <div className="space-y-1">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="pw">Mật khẩu</Label>
          <Input id="pw" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {mode === "in" ? "Đăng nhập" : "Tạo tài khoản"}
        </Button>
        <button type="button" className="w-full text-sm text-muted-foreground underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "Chưa có tài khoản? Tạo tài khoản" : "Đã có tài khoản? Đăng nhập"}
        </button>
        <Link to="/" className="block text-center text-sm text-muted-foreground">← Về trang chính</Link>
      </form>
    </div>
  );
}
