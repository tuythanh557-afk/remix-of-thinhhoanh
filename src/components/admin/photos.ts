import { supabase } from "@/integrations/supabase/client";

export const BUCKET = "anh-thanh-vien";
const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

/** Resizes a picked image on the device, uploads it and returns a long-lived link. */
export async function uploadPhoto(file: File, max = 900): Promise<{ url: string; path: string }> {
  const img = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("resize"))), "image/jpeg", 0.86));
  const path = `${crypto.randomUUID()}.jpg`;
  const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
  if (up.error) throw up.error;
  const sg = await supabase.storage.from(BUCKET).createSignedUrl(path, TEN_YEARS);
  if (sg.error) throw sg.error;
  return { url: sg.data.signedUrl, path };
}

export async function removePhotos(paths: (string | undefined)[]) {
  const p = paths.filter((x): x is string => !!x);
  if (p.length) await supabase.storage.from(BUCKET).remove(p);
}
