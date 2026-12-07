import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Seo } from "@/components/layout/Seo";
import { Button } from "@/components/ui/button";
import { Hint, Input, Label } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export default function UpdatePassword() {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    if (pw.length < 10 || !/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) return toast.error("Use 10+ characters with upper- and lowercase letters and a number.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Password updated");
    navigate("/");
  }
  return (
    <div className="container flex justify-center py-16">
      <Seo title="Choose a new password" description="Update your password." path="/auth/update-password" noindex />
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-[2rem] border bg-card p-8">
        <h1 className="text-3xl font-semibold">Choose a new password</h1>
        <div>
          <Label htmlFor="pw">New password</Label>
          <Input id="pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          <Hint>At least 10 characters with upper- and lowercase letters and a number.</Hint>
        </div>
        <Button type="submit" className="w-full" disabled={busy}>Save password</Button>
      </form>
    </div>
  );
}
