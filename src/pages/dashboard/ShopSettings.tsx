import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Hint, Input, Label, Textarea } from "@/components/ui/input";
import { saveShop, uploadImage } from "@/lib/api";
import { slugify } from "@/lib/utils";
import { useSeller } from "./useSeller";

export default function ShopSettings() {
  const { user, shop } = useSeller();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: "", slug: "", tagline: "", description: "", logo_url: "", banner_url: "" });
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (shop) setF({ name: shop.name, slug: shop.slug, tagline: shop.tagline ?? "", description: shop.description ?? "", logo_url: shop.logo_url ?? "", banner_url: shop.banner_url ?? "" });
  }, [shop]);

  async function upload(kind: "logo_url" | "banner_url", file?: File) {
    if (!file || !shop) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Images must be under 5 MB.");
    try {
      const url = await uploadImage(shop.id, file, "shop-assets");
      setF((x) => ({ ...x, [kind]: url }));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const slug = slugify(f.slug || f.name).slice(0, 40);
    if (f.name.trim().length < 2) return toast.error("Shop name must be at least 2 characters.");
    if (!/^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/.test(slug)) return toast.error("Shop URL must be 3–40 letters, numbers or dashes.");
    setBusy(true);
    try {
      await saveShop(user.id, { ...f, slug }, shop);
      await qc.invalidateQueries({ queryKey: ["my-shop"] });
      toast.success(shop ? "Shop saved" : "Your shop is open! Next: connect payouts.");
      if (!shop) navigate("/dashboard/payouts");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-5">
      {shop && <h1 className="text-3xl font-semibold">Shop settings</h1>}
      <div>
        <Label htmlFor="sname">Shop name</Label>
        <Input id="sname" required maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value, slug: slugTouched ? f.slug : slugify(e.target.value).slice(0, 40) })} />
      </div>
      <div>
        <Label htmlFor="sslug">Shop URL</Label>
        <div className="flex items-center rounded-xl border border-input bg-card pl-4 text-sm">
          <span className="text-muted-foreground">digitaldailyplanners.com/shop/</span>
          <input id="sslug" className="h-11 flex-1 bg-transparent pr-4 outline-none" maxLength={40} value={f.slug} onChange={(e) => { setSlugTouched(true); setF({ ...f, slug: e.target.value.toLowerCase() }); }} />
        </div>
      </div>
      <div>
        <Label htmlFor="stag">Tagline</Label>
        <Input id="stag" maxLength={120} placeholder="Minimal planners for calm, focused days" value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} />
      </div>
      <div>
        <Label htmlFor="sdesc">About your shop</Label>
        <Textarea id="sdesc" maxLength={4000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <Hint>Tell buyers who you are, what you design and which apps you test with.</Hint>
      </div>
      {shop ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {(["logo_url", "banner_url"] as const).map((k) => (
            <label key={k} className="flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed p-4 text-sm hover:border-foreground">
              {f[k] ? <img src={f[k]} alt="" className="h-24 w-full rounded-xl object-cover" /> : <ImagePlus className="h-6 w-6 text-muted-foreground" />}
              <span className="font-semibold">{k === "logo_url" ? "Logo (square)" : "Banner (wide)"}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => upload(k, e.target.files?.[0])} />
            </label>
          ))}
        </div>
      ) : (
        <Hint>You can add a logo and banner after your shop is created.</Hint>
      )}
      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}{shop ? "Save changes" : "Create shop"}</Button>
        {shop && <Button asChild variant="ghost"><Link to={`/shop/${shop.slug}`}>View shop</Link></Button>}
      </div>
    </form>
  );
}
