import { useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, CircleAlert, Loader2, PackageOpen, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/misc";
import { getMyProducts, saveProduct, uploadDeliverable, uploadImage, type ProductInput } from "@/lib/api";
import { useSeller } from "./useSeller";

/** One entry of kit.json, produced by the product build pipeline. */
interface KitItem {
  slug: string;
  title: string;
  description: string;
  price_cents: number;
  category: string;
  compatible_apps: string[];
  formats: string[];
  planner_year: number | null;
  dated: boolean;
  week_start: ProductInput["week_start"];
  orientation: ProductInput["orientation"];
  hyperlinked: boolean;
  page_count: number | null;
  tags: string[];
  images: string[]; // paths inside the zip, first = cover
  files: string[]; // deliverables inside the zip
}

type Status = { slug: string; title: string; state: "waiting" | "working" | "done" | "skipped" | "error"; note?: string };

const MIME: Record<string, string> = {
  pdf: "application/pdf",
  zip: "application/zip",
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

export default function ImportKit() {
  const { shop } = useSeller();
  const qc = useQueryClient();
  const [rows, setRows] = useState<Status[]>([]);
  const [busy, setBusy] = useState(false);
  const [publish, setPublish] = useState(true);
  const [step, setStep] = useState("");

  const set = (slug: string, patch: Partial<Status>) => setRows((r) => r.map((x) => (x.slug === slug ? { ...x, ...patch } : x)));

  async function run(file: File) {
    if (!file.name.toLowerCase().endsWith(".zip")) return toast.error("Choose the product kit .zip file.");
    setBusy(true);
    try {
      setStep("Opening the kit…");
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(file);
      const manifest = zip.file("kit.json");
      if (!manifest) throw new Error("This zip doesn't contain kit.json, so it isn't a Digital Daily Planners product kit.");
      const items = JSON.parse(await manifest.async("string")) as KitItem[];
      setRows(items.map((i) => ({ slug: i.slug, title: i.title, state: "waiting" })));
      const existing = new Set((await getMyProducts(shop!.id)).map((p) => p.slug));

      const asFile = async (path: string) => {
        const entry = zip.file(path);
        if (!entry) throw new Error(`Missing file in kit: ${path}`);
        const blob = await entry.async("blob");
        const ext = path.split(".").pop()!.toLowerCase();
        return new File([blob], path.split("/").pop()!, { type: MIME[ext] ?? "application/octet-stream" });
      };

      let done = 0;
      for (const it of items) {
        setStep(`Importing ${done + 1} of ${items.length}`);
        if (existing.has(it.slug)) {
          set(it.slug, { state: "skipped", note: "Already in your shop" });
          done++;
          continue;
        }
        set(it.slug, { state: "working", note: "Uploading images" });
        try {
          const urls: string[] = [];
          for (const img of it.images) urls.push(await uploadImage(shop!.id, await asFile(img)));
          const base: ProductInput = {
            slug: it.slug, title: it.title, description: it.description, price_cents: it.price_cents, category: it.category,
            compatible_apps: it.compatible_apps, formats: it.formats, planner_year: it.planner_year, dated: it.dated,
            week_start: it.week_start, orientation: it.orientation, hyperlinked: it.hyperlinked, page_count: it.page_count,
            tags: it.tags, cover_url: urls[0] ?? null, preview_urls: urls.slice(1), status: "draft",
          };
          const product = await saveProduct(shop!.id, base);
          for (const [k, path] of it.files.entries()) {
            set(it.slug, { note: `Uploading file ${k + 1} of ${it.files.length}` });
            await uploadDeliverable(shop!.id, product.id, await asFile(path));
          }
          if (publish) {
            try {
              await saveProduct(shop!.id, { ...base, status: "published" }, product.id);
              set(it.slug, { state: "done", note: "Published" });
            } catch (e) {
              set(it.slug, { state: "done", note: `Saved as draft: ${(e as Error).message}` });
            }
          } else {
            set(it.slug, { state: "done", note: "Saved as draft" });
          }
        } catch (e) {
          set(it.slug, { state: "error", note: (e as Error).message });
        }
        done++;
      }
      setStep("Finished");
      await qc.invalidateQueries({ queryKey: ["my-products"] });
      toast.success("Import finished");
    } catch (e) {
      toast.error((e as Error).message);
      setStep("");
    } finally {
      setBusy(false);
    }
  }

  const finished = rows.filter((r) => r.state === "done" || r.state === "skipped").length;
  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" aria-label="Back"><Link to="/dashboard/listings"><ArrowLeft /></Link></Button>
        <h1 className="text-3xl font-semibold">Import product kit</h1>
      </div>
      <Card className="space-y-4 p-6">
        <p className="text-sm text-muted-foreground">
          Upload a Digital Daily Planners product kit (.zip). Each product in the kit becomes a listing in your shop with its photos,
          description, tags, price and downloadable files. Products already in your shop are skipped, so it's safe to run again.
        </p>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" className="h-4 w-4 accent-[hsl(var(--primary))]" checked={publish} disabled={busy} onChange={(e) => setPublish(e.target.checked)} />
          Publish listings right away (otherwise they're saved as drafts)
        </label>
        <label className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-10 text-center hover:border-foreground ${busy ? "pointer-events-none opacity-60" : ""}`}>
          {busy ? <Loader2 className="h-9 w-9 animate-spin" /> : <UploadCloud className="h-9 w-9 text-muted-foreground" />}
          <span className="font-semibold">{busy ? step : "Choose the product kit .zip"}</span>
          <span className="text-xs text-muted-foreground">Keep this tab open until the import finishes.</span>
          <input type="file" accept=".zip,application/zip" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) run(f); }} />
        </label>
      </Card>
      {rows.length > 0 && (
        <Card>
          <div className="flex items-center justify-between border-b p-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><PackageOpen className="h-5 w-5" /> {finished} of {rows.length} done</h2>
            {!busy && <Button asChild size="sm"><Link to="/dashboard/listings">View listings</Link></Button>}
          </div>
          <ul className="divide-y">
            {rows.map((r) => (
              <li key={r.slug} className="flex items-start gap-3 p-3 text-sm">
                {r.state === "working" ? <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" /> :
                  r.state === "error" ? <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" /> :
                  r.state === "waiting" ? <span className="mt-1 h-3 w-3 shrink-0 rounded-full border" /> :
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />}
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.title}</p>
                  {r.note && <p className={`text-xs ${r.state === "error" ? "text-destructive" : "text-muted-foreground"}`}>{r.note}</p>}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
