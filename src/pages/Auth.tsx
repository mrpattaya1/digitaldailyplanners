import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Mail } from "lucide-react";
import { Seo } from "@/components/layout/Seo";
import { LogoMark } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Hint, Input, Label } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { isDemo, supabase } from "@/integrations/supabase/client";
import { safeNext } from "@/lib/safeNext";

const email = z.string().trim().email("Enter a valid email address.").max(254);
const password = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(128)
  .regex(/[a-z]/, "Add a lowercase letter.")
  .regex(/[A-Z]/, "Add an uppercase letter.")
  .regex(/[0-9]/, "Add a number.");

type Mode = "signin" | "signup" | "magic" | "reset";

export default function Auth() {
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const [mode, setMode] = useState<Mode>((params.get("mode") as Mode) || "signin");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate(next, { replace: true });
  }, [user, next, navigate]);

  const redirectTo = `${window.location.origin}${mode === "reset" ? "/auth/update-password" : next}`;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (isDemo || !supabase) return toast("Demo preview", { description: "Accounts turn on once Supabase is connected." });
    const em = email.safeParse(form.email);
    if (!em.success) return toast.error(em.error.issues[0].message);
    setBusy(true);
    try {
      if (mode === "signup") {
        const pw = password.safeParse(form.password);
        if (!pw.success) throw new Error(pw.error.issues[0].message);
        const { error } = await supabase.auth.signUp({
          email: em.data,
          password: form.password,
          options: { emailRedirectTo: redirectTo, data: { display_name: form.name.trim().slice(0, 60) } },
        });
        if (error) throw error;
        setSent("Check your inbox to confirm your email, then you're all set.");
      } else if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: em.data, password: form.password });
        if (error) throw new Error(error.message === "Invalid login credentials" ? "That email and password don't match." : error.message);
      } else if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({ email: em.data, options: { emailRedirectTo: redirectTo, shouldCreateUser: true } });
        if (error) throw error;
        setSent("We emailed you a secure sign-in link.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(em.data, { redirectTo });
        if (error) throw error;
        setSent("If an account exists for that email, a reset link is on its way.");
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const heading = { signin: "Welcome back", signup: "Create your account", magic: "Sign in with email link", reset: "Reset your password" }[mode];

  return (
    <div className="container flex justify-center py-12 md:py-20">
      <Seo title={heading} description="Sign in or create an account on Digital Daily Planners." path="/auth" noindex />
      <div className="w-full max-w-md rounded-[2rem] border bg-card p-8 shadow-sm">
        <LogoMark className="mx-auto h-12 w-12" />
        <h1 className="mt-4 text-center text-3xl font-semibold">{heading}</h1>
        {sent ? (
          <div className="mt-6 space-y-4 text-center">
            <Mail className="mx-auto h-10 w-10 text-secondary" />
            <p className="text-muted-foreground">{sent}</p>
            <Button variant="link" onClick={() => { setSent(null); setMode("signin"); }}>Back to sign in</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            {mode === "signup" && (
              <div>
                <Label htmlFor="name">Your name</Label>
                <Input id="name" autoComplete="name" maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
            )}
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            {(mode === "signin" || mode === "signup") && (
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  {mode === "signin" && <button type="button" onClick={() => setMode("reset")} className="mb-1.5 text-xs font-semibold hover:underline">Forgot password?</button>}
                </div>
                <Input id="password" type="password" required autoComplete={mode === "signup" ? "new-password" : "current-password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                {mode === "signup" && <Hint>At least 10 characters with upper- and lowercase letters and a number.</Hint>}
              </div>
            )}
            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />}
              {{ signin: "Sign in", signup: "Create account", magic: "Email me a link", reset: "Send reset link" }[mode]}
            </Button>
            <div className="space-y-2 pt-2 text-center text-sm">
              {mode !== "magic" && <button type="button" onClick={() => setMode("magic")} className="block w-full font-semibold hover:underline">Sign in with a magic link instead</button>}
              {mode === "signup" ? (
                <p className="text-muted-foreground">Already have an account? <button type="button" onClick={() => setMode("signin")} className="font-semibold text-foreground hover:underline">Sign in</button></p>
              ) : (
                <p className="text-muted-foreground">New here? <button type="button" onClick={() => setMode("signup")} className="font-semibold text-foreground hover:underline">Create an account</button></p>
              )}
            </div>
            {mode === "signup" && (
              <p className="text-center text-xs text-muted-foreground">
                By creating an account you agree to our <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>.
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
