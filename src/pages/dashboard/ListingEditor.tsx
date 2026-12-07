import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, FileUp, ImagePlus, Link2, Loader2, Trash2, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Hint, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/misc";
import { ALLOWED_UPLOAD_EXT, APPS, CATEGORIES, FORMATS } from "@/data/catalog";
import {
  addDeliveryLink, deleteProduct, getMyProduct, getPlans, removeDeliverable, saveProduct, uploadDeliverable, uploadImage, type ProductInput,
} from "@/lib/api";
import { cn, slugify } from "@/lib/utils";
import type { ProductFile } from "@/integrations/supabase/types";
import { useSeller } from "./useSeller";

const schema = z.object({
  title: z.string().trim().min(5, "Title needs at least 5 characters.").max(140),
  description: z.string().trim().min(30, "Add a description of at least 30 characters so buyers know what they get.").max(10000),
  price: z.number({ message: "Enter a price." }).max(500, "Max price is $500.").refine((v) => v === 0 || v >= 1, "Paid items must be at least $1 (or set 0 for free)."),
  category: z.string().min(1, "Choose a category."),
  compatible_apps: z.array(z.string()).min(1, "Pick at least one compatible app."),
  tags: z.array(z.string().max(30)).max(13, "Use up to 13 tags."),
});

const empty = {
  title: "", description: "", price: "12.00", category: "digital-planners", compatible_apps: ["GoodNotes", "Notability"] as string[],
  formats: ["pdf"] as string[], planner_year: "", dated: false, week_start: "both", orientation: "portrait", hyperlinked: true,
  page_count: "", tags: "", cover_url: "", preview_urls: [] as string[], status: "draft" as "draft" | "published" | "archived",
};

export default function ListingEditor() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const { shop } = useSeller();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [f, setF] = useState(empty);
  const [files, setFiles] = useState<ProductFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [link, setLink] = useState({ url: "", label: "" });
  const plans = useQuery({ queryKey: ["plans"], queryFn: getPlans });
  const maxMb = plans.data?.find((p) => p.id === shop!.plan_id)?.max_file_mb ?? 100;

  const existing = useQuery({ queryKey: ["my-product", id], queryFn: () => getMyProduct(id!), enabled: !isNew });
  useEffect(() => {
    const p = existing.data?.product;
    if (!p) return;
    setF({
      title: p.title, description: p.description, price: (p.price_cents / 100).toFixed(2), category: p.category,
      compatible_apps: p.compatible_apps, formats: p.formats, planner_year: p.planner_year ? String(p.planner_year) : "",
      dated: p.dated, week_start: p.week_start ?? "", orientation: p.orientation ?? "", hyperlinked: p.hyperlinked,
      page_count: p.page_count ? String(p.page_count) : "", tags: p.tags.join(", "), cover_url: p.cover_url ?? "",
      preview_urls: p.preview_urls, status: p.status,
    });
    setFiles(existing.data!.files);
  }, [existing.data]);

  const toggle = (k: "compatible_apps" | "formats", v: string) =>
    setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));

  async function addImages(list: FileList | null, as: "cover" | "preview") {
    if (!list?.length) return;
    for (const file of Array.from(list)) {
      if (!/^image\/(png|jpeg|webp|avif)$/.test(file.type)) { toast.error(`${file.name}: use PNG, JPG, WEBP or AVIF.`); continue; }
      if (file.size > 10 * 1024 * 1024) { toast.error(`${file.name}: images must be under 10 MB.`); continue; }
      setUploading(file.name);
      try {
        const url = await uploadImage(shop!.id, file);
        setF((x) => (as === "cover" ? { ...x, cover_url: url } : { ...x, preview_urls: [...x.preview_urls, url].slice(0, 10) }));
      } catch (e) {
        toast.error((e as Error).message);
      }
    }
    setUploading(null);
  }

  async function addFiles(list: FileList | null) {
    if (!list?.length || isNew) return;
    for (const file of Array.from(list)) {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (!ALLOWED_UPLOAD_EXT.includes(ext)) { toast.error(`${file.name}: .${ext} files aren't supported.`); continue; }
      if (file.size > maxMb * 1024 * 1024) { toast.error(`${file.name} is larger than your plan's ${maxMb} MB limit.`); continue; }
      setUploading(file.name);
      try {
        const rec = await uploadDeliverable(shop!.id, id!, file);
        setFiles((x) => [...x, rec]);
        toast.success(`${file.name} uploaded`);
      } catch (e) {
        toast.error((e as Error).message);
      }
    }
    setUploading(null);
  }

  async function addLink() {
    try {
      const u = new URL(link.url);
      if (u.protocol !== "https:") throw new Error();
    } catch {
      return toast.error("Enter a full https:// link.");
    }
    const rec = await addDeliveryLink(id!, link.url, link.label.trim() || "Template link").catch((e) => { toast.error(e.message); return null; });
    if (rec) { setFiles((x) => [...x, rec]); setLink({ url: "", label: "" }); }
  }

  async function submit(e: FormEvent, status?: "draft" | "published") {
    e.preventDefault();
    const tags = f.tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
    const parsed = schema.safeParse({ ...f, price: Number(f.price), tags });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    const nextStatus = status ?? f.status;
    if (nextStatus === "published" && !isNew && files.length === 0) return toast.error("Add at least one file or link before publishing.");
    if (nextStatus === "published" && isNew) return toast.error("Save as a draft first, then upload your files and publish.");

    const input: ProductInput = {
      title: parsed.data.title,
      description: parsed.data.description,
      price_cents: Math.round(parsed.data.price * 100),
      category: parsed.data.category,
      compatible_apps: parsed.data.compatible_apps,
      formats: f.formats,
      planner_year: f.planner_year ? Number(f.planner_year) : null,
      dated: f.dated,
      week_start: (f.week_start || null) as ProductInput["week_start"],
      orientation: (f.orientation || null) as ProductInput["orientation"],
      hyperlinked: f.hyperlinked,
      page_count: f.page_count ? Number(f.page_count) : null,
      tags,
      cover_url: f.cover_url || null,
      preview_urls: f.preview_urls,
      status: nextStatus,
      slug: isNew ? `${slugify(parsed.data.title).slice(0, 80)}-${Math.random().toString(36).slice(2, 7)}` : existing.data!.product.slug,
    };
    setBusy(true);
    try {
      const saved = await saveProduct(shop!.id, input, isNew ? undefined : id);
      await qc.invalidateQueries({ queryKey: ["my-products"] });
      if (isNew) {
        toast.success("Draft saved. Now upload your files.");
        navigate(`/dashboard/listings/${saved.id}`, { replace: true });
      } else {
        setF((x) => ({ ...x, status: saved.status }));
        await qc.invalidateQueries({ queryKey: ["my-product", id] });
        toast.success(saved.status === "published" ? "Listing is live!" : "Saved");
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this listing permanently? Listings with sales can only be archived.")) return;
    try {
      await deleteProduct(id!);
      await qc.invalidateQueries({ queryKey: ["my-products"] });
      navigate("/dashboard/listings");
    } catch {
      toast.error("This listing has sales, so it can't be deleted. Set it to Archived instead.");
    }
  }

  if (!isNew && existing.isLoading) return <Loader2 className="mx-auto mt-20 h-8 w-8 animate-spin text-muted-foreground" />;

  return (
    <form onSubmit={(e) => submit(e)} className="space-y-6 pb-24">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" aria-label="Back"><Link to="/dashboard/listings"><ArrowLeft /></Link></Button>
        <h1 className="text-3xl font-semibold">{isNew ? "New listing" : "Edit listing"}</h1>
        {!isNew && existing.data?.product.status === "published" && (
          <Link to={`/listing/${existing.data.product.slug}`} className="ml-auto text-sm font-semibold underline">View live</Link>
        )}
      </div>

      <Section title="Photos" hint="The first image is your thumbnail. Square images (2000×2000) look best. Show the cover, inside pages and the app in use.">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          <ImageSlot url={f.cover_url} label="Cover" onPick={(l) => addImages(l, "cover")} onRemove={() => setF({ ...f, cover_url: "" })} big />
          {f.preview_urls.map((u, i) => (
            <ImageSlot key={u} url={u} label={`Preview ${i + 1}`} onRemove={() => setF({ ...f, preview_urls: f.preview_urls.filter((x) => x !== u) })} />
          ))}
          {f.preview_urls.length < 9 && <ImageSlot label="Add preview" onPick={(l) => addImages(l, "preview")} multiple />}
        </div>
      </Section>

      <Section title="Listing details">
        <div>
          <Label htmlFor="title">Title</Label>
          <Input id="title" maxLength={140} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="2027 Digital Planner for GoodNotes — Hyperlinked, Minimal" />
          <Hint>Lead with what buyers search for: year, type, app and style.</Hint>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="cat">Category</Label>
            <Select id="cat" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="price">Price (USD)</Label>
            <Input id="price" type="number" inputMode="decimal" min="0" max="500" step="0.01" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
            <Hint>$1–$500, or 0 for a free download.</Hint>
          </div>
        </div>
        <div>
          <Label htmlFor="desc">Description</Label>
          <Textarea id="desc" className="min-h-48" maxLength={10000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })}
            placeholder={"What's inside, page types, how hyperlinks work, which apps you tested, and what files buyers receive."} />
        </div>
        <div>
          <Label htmlFor="tags">Tags</Label>
          <Input id="tags" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} placeholder="2027 planner, goodnotes planner, minimal, ipad planner" />
          <Hint>Up to 13, separated by commas.</Hint>
        </div>
      </Section>

      <Section title="Planner specs" hint="These power the search filters, so fill in everything that applies.">
        <div>
          <Label>Works with</Label>
          <ChipGroup options={[...APPS]} value={f.compatible_apps} onToggle={(v) => toggle("compatible_apps", v)} />
        </div>
        <div>
          <Label>What buyers receive</Label>
          <ChipGroup options={FORMATS.map((x) => x.id)} labels={Object.fromEntries(FORMATS.map((x) => [x.id, x.label]))} value={f.formats} onToggle={(v) => toggle("formats", v)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="dated">Calendar</Label>
            <Select id="dated" value={f.dated ? "dated" : "undated"} onChange={(e) => setF({ ...f, dated: e.target.value === "dated" })}>
              <option value="undated">Undated</option><option value="dated">Dated</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="year">Year</Label>
            <Select id="year" value={f.planner_year} onChange={(e) => setF({ ...f, planner_year: e.target.value })}>
              <option value="">None</option>
              {[2026, 2027, 2028].map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="week">Week starts</Label>
            <Select id="week" value={f.week_start} onChange={(e) => setF({ ...f, week_start: e.target.value })}>
              <option value="">N/A</option><option value="monday">Monday</option><option value="sunday">Sunday</option><option value="both">Both versions</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="orient">Orientation</Label>
            <Select id="orient" value={f.orientation} onChange={(e) => setF({ ...f, orientation: e.target.value })}>
              <option value="">N/A</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option><option value="both">Both</option>
            </Select>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="pages">Page count</Label>
            <Input id="pages" type="number" min="1" max="20000" value={f.page_count} onChange={(e) => setF({ ...f, page_count: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 self-end pb-3 text-sm font-semibold">
            <input type="checkbox" className="h-4 w-4 accent-[hsl(var(--primary))]" checked={f.hyperlinked} onChange={(e) => setF({ ...f, hyperlinked: e.target.checked })} />
            Hyperlinked tabs & calendar
          </label>
        </div>
      </Section>

      <Section title="Digital files" hint={`Delivered privately to buyers after purchase. Allowed: ${ALLOWED_UPLOAD_EXT.map((e) => "." + e).join(", ")}. Max ${maxMb >= 1000 ? maxMb / 1000 + " GB" : maxMb + " MB"} per file on your plan.`}>
        {isNew ? (
          <p className="rounded-2xl bg-muted/60 p-4 text-sm">Save a draft first. Then you can upload files here.</p>
        ) : (
          <>
            <label className={cn("flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center hover:border-foreground", uploading && "pointer-events-none opacity-60")}>
              {uploading ? <Loader2 className="h-8 w-8 animate-spin" /> : <UploadCloud className="h-8 w-8 text-muted-foreground" />}
              <span className="font-semibold">{uploading ? `Uploading ${uploading}…` : "Click to upload files"}</span>
              <span className="text-xs text-muted-foreground">PDF planners, PNG stickers, ZIP bundles, .goodnotes / .nbn / .nsbx</span>
              <input type="file" multiple className="sr-only" accept={ALLOWED_UPLOAD_EXT.map((e) => "." + e).join(",")} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </label>
            <div className="grid gap-2 sm:grid-cols-[1fr_200px_auto]">
              <Input placeholder="https://www.notion.so/… or https://www.canva.com/…" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} aria-label="Template link" />
              <Input placeholder="Label (optional)" value={link.label} onChange={(e) => setLink({ ...link, label: e.target.value })} aria-label="Link label" maxLength={120} />
              <Button type="button" variant="soft" onClick={addLink} disabled={!link.url}><Link2 /> Add link</Button>
            </div>
            {files.length > 0 && (
              <ul className="divide-y rounded-2xl border">
                {files.map((fl) => (
                  <li key={fl.id} className="flex items-center gap-3 p-3 text-sm">
                    {fl.kind === "link" ? <Link2 className="h-4 w-4 shrink-0" /> : <FileUp className="h-4 w-4 shrink-0" />}
                    <span className="flex-1 truncate">{fl.label}</span>
                    {fl.size_bytes != null && <span className="text-xs text-muted-foreground">{(fl.size_bytes / 1048576).toFixed(1)} MB</span>}
                    <button type="button" aria-label={`Remove ${fl.label}`} className="rounded-full p-1.5 hover:bg-muted"
                      onClick={async () => { await removeDeliverable(fl).catch((e) => toast.error(e.message)); setFiles((x) => x.filter((y) => y.id !== fl.id)); }}>
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Section>

      {!isNew && (
        <Section title="Visibility">
          <Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as typeof f.status })} aria-label="Status" className="max-w-xs">
            <option value="draft">Draft (hidden)</option>
            <option value="published">Published (live)</option>
            <option value="archived">Archived (hidden, keeps sales history)</option>
          </Select>
          {!shop!.payouts_enabled && f.price !== "0" && f.price !== "0.00" && (
            <p className="text-sm text-primary">Heads up: buyers can't purchase paid items until you <Link to="/dashboard/payouts" className="font-semibold underline">connect payouts</Link>.</p>
          )}
        </Section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur">
        <div className="container flex items-center gap-3 py-3">
          {!isNew && <Button type="button" variant="ghost" className="text-destructive" onClick={remove}><Trash2 /> Delete</Button>}
          <div className="ml-auto flex gap-2">
            {isNew ? (
              <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Save draft</Button>
            ) : (
              <>
                <Button type="submit" variant="outline" disabled={busy}>Save</Button>
                {f.status !== "published" && <Button type="button" disabled={busy} onClick={(e) => submit(e as unknown as FormEvent, "published")}>{busy && <Loader2 className="animate-spin" />} Publish</Button>}
              </>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card className="space-y-4 p-6">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </Card>
  );
}

function ChipGroup({ options, value, onToggle, labels }: { options: string[]; value: string[]; onToggle: (v: string) => void; labels?: Record<string, string> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} type="button" onClick={() => onToggle(o)} aria-pressed={value.includes(o)}
          className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition", value.includes(o) ? "border-foreground bg-foreground text-background" : "hover:border-foreground")}>
          {labels?.[o] ?? o}
        </button>
      ))}
    </div>
  );
}

function ImageSlot({ url, label, onPick, onRemove, big, multiple }: { url?: string; label: string; onPick?: (l: FileList | null) => void; onRemove?: () => void; big?: boolean; multiple?: boolean }) {
  return (
    <div className={cn("relative aspect-square overflow-hidden rounded-2xl border-2 border-dashed", big && "border-solid border-foreground/20")}>
      {url ? (
        <>
          <img src={url} alt={label} className="h-full w-full object-cover" />
          {onRemove && <button type="button" onClick={onRemove} aria-label={`Remove ${label}`} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white"><X className="h-4 w-4" /></button>}
          {onPick && (
            <label className="absolute inset-x-0 bottom-0 cursor-pointer bg-black/50 py-1 text-center text-xs font-semibold text-white">
              Replace<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="sr-only" onChange={(e) => onPick(e.target.files)} />
            </label>
          )}
        </>
      ) : (
        <label className="flex h-full cursor-pointer flex-col items-center justify-center gap-1 p-2 text-center text-xs font-semibold text-muted-foreground hover:bg-muted">
          <ImagePlus className="h-6 w-6" /> {label}
          <input type="file" multiple={multiple} accept="image/png,image/jpeg,image/webp,image/avif" className="sr-only" onChange={(e) => { onPick?.(e.target.files); e.target.value = ""; }} />
        </label>
      )}
    </div>
  );
}
