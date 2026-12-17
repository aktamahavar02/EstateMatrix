/**
 * Take building photos and renders out of each project's brochure and put them on our own storage (Cloudflare R2),
 * so the site can show what the project looks like. GujRERA's own photos are construction-site shots.
 *
 * It reads the images embedded in the brochure's first pages, not the pages themselves: GujRERA stamps a seal
 * over every page, but the seal is a separate layer, so the embedded photos come out clean. Floor plans, logos
 * and flat cover art are skipped (mostly white, or too plain). The first photo-like image is the `cover`, the
 * next few the `gallery`. A brochure with none keeps the project on GujRERA's photos.
 *
 * Each image is stored at three widths (thumb, card, full; gallery images skip thumb) as
 * `projects/<projectId>/<kind>/<hash>-<size>.webp`, named by a hash of the full-size file: a file never changes,
 * so R2 serves it as cacheable for good. Rows go in `project_image`; the site builds URLs from R2_PUBLIC_URL.
 * A new brochure replaces the project's brochure rows. Files no row points to are left in the bucket.
 *
 *   pnpm fetch:brochure-images                   # projects whose brochure was never looked at (active first)
 *   pnpm fetch:brochure-images --limit 20
 *   pnpm fetch:brochure-images 1234 5678         # these projects, looked at again
 *   pnpm fetch:brochure-images --dry-run --limit 5   # write data/brochure-images/projects/… only: no upload or DB write
 *
 * Run it from your own machine (GujRERA drops connections from cloud hosts). Needs DATABASE_URL, plus for uploads
 * R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET and R2_PUBLIC_URL (the bucket's public base
 * URL), all read from apps/server/.env. Without the R2 values it says so and exits 0, so scripts/sync-gujrera.ts
 * goes on. Exits 75 when GujRERA downloads failed, for sync-gujrera to retry.
 */
import { config } from "dotenv";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { COMPACT_TABLES, compactTables } from "./db-compact.ts";

config({ path: resolve(import.meta.dirname, "../apps/server/.env"), quiet: true });

const OUT_DIR = resolve(import.meta.dirname, "../data/brochure-images");
const CONCURRENCY = 2; // decoded brochure images take hundreds of MB each
/** Brochures put their hero render early; later pages are floor plans and specifications. */
const PAGES_LOOKED_AT = 6;
const DOWNLOAD_TIMEOUT_MS = 120_000;
const MAX_PDF_BYTES = 150 * 1024 * 1024;
/** Widths stored per size: map popups and compare, list cards, the project page. */
const WIDTHS = { thumb: 320, card: 640, full: 1600 } as const;
type Size = keyof typeof WIDTHS;
/** Sizes stored per kind: only the cover shows as a thumbnail. */
const SIZES_FOR = { cover: ["thumb", "card", "full"], gallery: ["card", "full"] } as const satisfies Record<string, Size[]>;
/** Cover plus this many gallery images, at most. */
const MAX_IMAGES = 6;
/** Narrower embedded images are icons or decoration. */
const MIN_SOURCE_WIDTH = 400;
const WEBP_QUALITY = 78;
const R2_KEYS = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL"] as const;

type Raw = { width: number; height: number; kind: number; data?: Uint8ClampedArray | Uint8Array; bitmap?: unknown };
type Canvas = import("@napi-rs/canvas").Canvas;

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const li = args.indexOf("--limit");
  const limit = li >= 0 ? Number(args[li + 1]) : undefined;
  const ids = args.filter((a, i) => /^\d+$/.test(a) && args[i - 1] !== "--limit").map(Number);

  const missing = R2_KEYS.filter((k) => !process.env[k]);
  if (!dryRun && missing.length) {
    console.log(`Brochure images skipped: set ${missing.join(", ")} in apps/server/.env to upload them.`);
    return;
  }

  const { closeDb, db } = await import("../packages/db/src/index.ts");
  const { projectsNeedingBrochureImage, saveBrochureImages } = await import("../packages/api/src/rera/store.ts");
  const { imageKey } = await import("../packages/api/src/rera/images.ts");
  const { gujreraFileUrl } = await import("../packages/api/src/rera/format.ts");
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const { createCanvas } = await import("@napi-rs/canvas");
  const { AwsClient } = await import("aws4fetch");
  const r2 = dryRun
    ? null
    : new AwsClient({
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
        service: "s3",
        region: "auto",
      });

  /** Draw a decoded pdf.js image onto a canvas (pdf.js hands images over as raw RGB, RGBA or 1-bit data). */
  const toCanvas = (img: Raw): Canvas | null => {
    const c = createCanvas(img.width, img.height);
    const ctx = c.getContext("2d");
    if (img.bitmap) {
      ctx.drawImage(img.bitmap as never, 0, 0);
      return c;
    }
    const d = img.data;
    if (!d) return null;
    const out = ctx.createImageData(img.width, img.height);
    const px = img.width * img.height;
    if (img.kind === pdfjs.ImageKind.RGBA_32BPP) out.data.set(d.subarray(0, px * 4));
    else if (img.kind === pdfjs.ImageKind.RGB_24BPP) {
      for (let p = 0, q = 0; q < px * 4; p += 3, q += 4) {
        out.data[q] = d[p];
        out.data[q + 1] = d[p + 1];
        out.data[q + 2] = d[p + 2];
        out.data[q + 3] = 255;
      }
    } else return null; // 1-bit images are line art, never a photo
    ctx.putImageData(out, 0, 0);
    return c;
  };

  /**
   * Photo-like: big enough, not a banner, not mostly white (floor plans, documents) and not one flat colour
   * (cover art, logos). Judged on a 48 px thumbnail.
   */
  const looksLikePhoto = (c: Canvas) => {
    const { width: w, height: h } = c;
    if (Math.min(w, h) < 600 || w / h > 2.4 || h / w > 2.4) return false;
    const t = createCanvas(48, 48);
    const tx = t.getContext("2d");
    tx.drawImage(c, 0, 0, 48, 48);
    const d = tx.getImageData(0, 0, 48, 48).data;
    let white = 0;
    let sum = 0;
    let sq = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (Math.min(d[i], d[i + 1], d[i + 2]) > 225) white++;
      const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      sum += y;
      sq += y * y;
    }
    const n = d.length / 4;
    const spread = Math.sqrt(sq / n - (sum / n) ** 2);
    return white / n < 0.3 && spread > 35;
  };

  async function download(uid: string): Promise<Uint8Array | null> {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(gujreraFileUrl(uid), {
          headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64; rv:159.0) Gecko/20100101 Firefox/159.0" },
          signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
        });
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
        const chunks: Uint8Array[] = [];
        let bytes = 0;
        for await (const chunk of res.body) {
          bytes += chunk.byteLength;
          if (bytes > MAX_PDF_BYTES) throw new Error("over 150 MB");
          chunks.push(chunk);
        }
        return new Uint8Array(Buffer.concat(chunks));
      } catch (e) {
        if (attempt === 3) {
          console.warn(`  download failed: ${(e as Error).message}`);
          return null;
        }
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    }
    return null;
  }

  /** `c` scaled down to `width` (never up), as WebP. */
  const encode = async (c: Canvas, width: number) => {
    const w = Math.min(width, c.width);
    const out = createCanvas(w, Math.round((c.height * w) / c.width));
    out.getContext("2d").drawImage(c, 0, 0, out.width, out.height);
    return { body: await out.encode("webp", WEBP_QUALITY), width: out.width, height: out.height };
  };

  type Found = {
    kind: keyof typeof SIZES_FOR;
    hash: string;
    page: number;
    width: number;
    height: number;
    files: Partial<Record<Size, Buffer>>;
  };

  /** The photo-like images in the first pages, encoded at every size their kind keeps; the first is the cover. */
  async function collect(pdf: Uint8Array): Promise<Found[]> {
    const task = pdfjs.getDocument({ data: pdf, verbosity: 0 });
    const doc = await task.promise;
    const found: Found[] = [];
    try {
      for (let n = 1; n <= Math.min(doc.numPages, PAGES_LOOKED_AT) && found.length < MAX_IMAGES; n++) {
        const page = await doc.getPage(n);
        const ops = await page.getOperatorList();
        const seen = new Set<string>();
        for (let i = 0; i < ops.fnArray.length && found.length < MAX_IMAGES; i++) {
          if (ops.fnArray[i] !== pdfjs.OPS.paintImageXObject) continue;
          const name = ops.argsArray[i][0] as string;
          // "g_…" objects are shared across pages: GujRERA's seal, the developer's logo. Never the photo.
          if (name.startsWith("g_") || seen.has(name)) continue;
          seen.add(name);
          const img = await new Promise<Raw | null>((r) => page.objs.get(name, r as never));
          if (!img || img.width < MIN_SOURCE_WIDTH) continue;
          const c = toCanvas(img);
          if (!c || !looksLikePhoto(c)) continue;
          const kind = found.length ? "gallery" : "cover";
          const full = await encode(c, WIDTHS.full);
          const hash = createHash("sha256").update(full.body).digest("hex").slice(0, 16);
          // The same picture can sit on two pages.
          if (found.some((f) => f.hash === hash)) continue;
          const files: Found["files"] = { full: full.body };
          for (const size of SIZES_FOR[kind]) if (size !== "full") files[size] = (await encode(c, WIDTHS[size])).body;
          found.push({ kind, hash, page: n, width: full.width, height: full.height, files });
        }
        page.cleanup();
      }
      return found;
    } finally {
      await task.destroy();
    }
  }

  async function upload(key: string, body: Buffer): Promise<void> {
    const url = `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${process.env.R2_BUCKET}/${key}`;
    const res = await r2!.fetch(url, {
      method: "PUT",
      body: new Uint8Array(body),
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
    });
    if (!res.ok) throw new Error(`R2 answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }

  let failed = 0;
  let found = 0;
  let none = 0;
  try {
    const todo = await projectsNeedingBrochureImage({ ids, limit });
    console.log(`${todo.length} brochures to look at${dryRun ? ", dry run: nothing uploaded or saved" : ""}`);
    let next = 0;
    let done = 0;
    const startedAt = Date.now();
    async function worker() {
      while (next < todo.length) {
        const { id, brochureUid } = todo[next++];
        const pdf = await download(brochureUid);
        if (!pdf) {
          failed++;
          console.log(`project ${id}: brochure not downloaded`);
          continue;
        }
        try {
          const images = await collect(pdf);
          if (images.length) found++;
          else none++;
          let bytes = 0;
          for (const img of images)
            for (const [size, body] of Object.entries(img.files) as [Size, Buffer][]) {
              const key = imageKey(id, img.kind, img.hash, size);
              bytes += body.length;
              if (dryRun) {
                mkdirSync(dirname(resolve(OUT_DIR, key)), { recursive: true });
                writeFileSync(resolve(OUT_DIR, key), body);
              } else await upload(key, body);
            }
          // Saved even when nothing was found, so the same brochure is not downloaded again.
          if (!dryRun)
            await saveBrochureImages(
              id,
              brochureUid,
              images.map((img, i) => ({
                kind: img.kind,
                hash: img.hash,
                sizes: Object.keys(img.files),
                width: img.width,
                height: img.height,
                sourcePage: img.page,
                sortOrder: i === 0 ? 0 : i - 1,
              })),
            );
          console.log(
            `project ${id}: ${images.length ? `${images.length} image${images.length > 1 ? "s" : ""}, ${Math.round(bytes / 1024)} KB` : "no photo in the brochure"}`,
          );
        } catch (e) {
          failed++;
          console.warn(`project ${id} failed: ${((e as Error).cause as Error | undefined)?.message ?? (e as Error).message}`);
        }
        if (++done % 25 === 0) {
          const each = (Date.now() - startedAt) / done;
          console.log(`${done}/${todo.length} · about ${Math.round((each * (todo.length - done)) / 60_000)} min left`);
        }
      }
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    console.log(`\n${found} with photos, ${none} without, ${failed} failed`);
    if (!dryRun && found + none) await compactTables(db.$client, COMPACT_TABLES.images);
    if (failed) process.exitCode = 75;
  } finally {
    await closeDb();
  }
}

await main();
