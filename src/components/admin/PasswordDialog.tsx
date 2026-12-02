import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

export function PasswordDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 6) { toast.error("Mật khẩu mới cần ít nhất 6 ký tự."); return; }
    if (pw !== pw2) { toast.error("Hai lần nhập mật khẩu mới không khớp."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw, current_password: cur });
    setBusy(false);
    if (error) { toast.error("Không đổi được mật khẩu. Hãy kiểm tra mật khẩu hiện tại."); return; }
    toast.success("Đã đổi mật khẩu");
    setCur(""); setPw(""); setPw2("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Đổi mật khẩu</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1"><Label htmlFor="pw-cur">Mật khẩu hiện tại</Label>
            <Input id="pw-cur" type="password" autoComplete="current-password" required value={cur} onChange={(e) => setCur(e.target.value)} /></div>
          <div className="space-y-1"><Label htmlFor="pw-new">Mật khẩu mới</Label>
            <Input id="pw-new" type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <div className="space-y-1"><Label htmlFor="pw-new2">Nhập lại mật khẩu mới</Label>
            <Input id="pw-new2" type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Huỷ</Button>
            <Button type="submit" disabled={busy}>Đổi mật khẩu</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
