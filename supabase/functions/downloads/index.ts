// Returns short-lived signed download URLs, only to verified buyers (or the seller).
import { admin, assertUuid, handler, HttpError, json, readJson, requireUser } from "../_shared/http.ts";

Deno.serve(handler(async (req) => {
  const user = await requireUser(req);
  const { product_id } = await readJson<{ product_id?: string }>(req);
  const productId = assertUuid(product_id, "product");
  const db = admin();

  const { data: product } = await db.from("products").select("id, shop_id, shops!inner(owner_id)").eq("id", productId).maybeSingle();
  if (!product) throw new HttpError(404, "Not found.");
  // deno-lint-ignore no-explicit-any
  const isOwner = (product as any).shops.owner_id === user.id;
  if (!isOwner) {
    const { data: order } = await db.from("orders").select("id").eq("buyer_id", user.id).eq("product_id", productId).eq("status", "paid").maybeSingle();
    if (!order) throw new HttpError(403, "Purchase this item to download it.");
  }

  const { data: files, error } = await db.from("product_files").select("id, kind, label, storage_path, external_url, size_bytes").eq("product_id", productId).order("created_at");
  if (error) throw error;

  const out = await Promise.all((files ?? []).map(async (f) => {
    if (f.kind === "link") return { id: f.id, label: f.label, kind: "link", url: f.external_url };
    const name = f.storage_path!.split("/").pop()!.replace(/^[0-9a-f-]{36}-/, "");
    const { data, error } = await db.storage.from("product-files").createSignedUrl(f.storage_path!, 300, { download: name });
    if (error) throw error;
    return { id: f.id, label: f.label, kind: "file", url: data.signedUrl, size_bytes: f.size_bytes };
  }));
  return json(req, { files: out, expires_in: 300 });
}));
