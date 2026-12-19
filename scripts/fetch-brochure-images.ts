/**
 * Take building photos and renders out of each project's brochure and put them on our own storage (Cloudflare R2),
 * so the site can show what the project looks like. GujRERA's own photos are construction-site shots.
 *
 * It reads the images embedded in the brochure's pages, in page order, not the pages themselves: GujRERA stamps a
 * seal over every page, but the seal is a separate layer, so the embedded images come out clean. The first image
 * is the `cover`, the rest (up to 10 in all) the `gallery`, whatever they show. Only the seal, logos and icons
 * (images shared across pages, and small ones) and blank one-colour panels are skipped. A brochure with none keeps the project on GujRERA's photos.
 *
 * Each image is stored at three widths (thumb, card, full; gallery images skip thumb) as
 * `projects/<projectId>/<kind>/<hash>-<size>.webp`, named by a hash of the full-size file: a file never changes,
 * so R2 serves it as cacheable for good. Rows go in `project_image`; the site builds URLs from R2_PUBLIC_URL.
 * A new brochure replaces the project's brochure rows, and files no row points to are deleted from the bucket.
 *
 *   pnpm fetch:brochure-images                   # active projects (RERA filing in the last 2 years) in DISTRICTS,
 *                                                # newest RERA registrations first,
 *                                                # whose brochure was never looked at
 *   pnpm fetch:brochure-images --district Surat,Rajkot   # these districts instead (GujRERA's district names)
 *   pnpm fetch:brochure-images --district all    # every district
 *   pnpm fetch:brochure-images --limit 20
 *   pnpm fetch:brochure-images --concurrency 2   # fewer brochures at once (default 5), for less memory
 *   pnpm fetch:brochure-images 1234 5678         # these projects, looked at again
 *   pnpm fetch:brochure-images --dry-run --limit 5   # write data/brochure-images/projects/… only: no upload or DB write
 *
 * Run it from your own machine (GujRERA drops connections from cloud hosts). Needs DATABASE_URL, plus for uploads
 * R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET and R2_PUBLIC_URL (the bucket's public base
 * URL), all read from apps/server/.env. Without the R2 values it says so and exits 0, so scripts/sync-gujrera.ts
 * goes on. With --retry-exit (scripts/sync-gujrera.ts passes it) it exits 75 when GujRERA downloads failed, so the
 * step is retried; otherwise it always exits 0 and the summary says what failed.
 */
import { config } from "dotenv";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { COMPACT_TABLES, compactTables } from "./db-compact.ts";

config({ path: resolve(import.meta.dirname, "../apps/server/.env"), quiet: true });

const OUT_DIR = resolve(import.meta.dirname, "../data/brochure-images");
/**
 * Brochures worked on at once (--concurrency N to change). Each can hold a few hundred MB while its images are
 * decoded, so 5 peaks near 2–3 GB of memory.
 */
const DEFAULT_CONCURRENCY = 5;
/** Tries per PDF download and per R2 request; waits double each time from RETRY_BASE_MS (2 s, 4 s, 8 s, 16 s). */
const ATTEMPTS = 5;
const RETRY_BASE_MS = 2000;
/** Before the second pass over brochures that did not download: GujRERA often recovers within a minute or two. */
const SECOND_PASS_WAIT_MS = 60_000;
const DOWNLOAD_TIMEOUT_MS = 120_000;
const MAX_PDF_BYTES = 150 * 1024 * 1024;
/** Widths stored per size: map popups and compare, list cards, the project page. */
const WIDTHS = { thumb: 320, card: 640, full: 1920 } as const;
type Size = keyof typeof WIDTHS;
/** Sizes stored per kind: only the cover shows as a thumbnail. */
const SIZES_FOR = { cover: ["thumb", "card", "full"], gallery: ["card", "full"] } as const satisfies Record<string, Size[]>;
/** The big cities' districts, done by default: R2's free tier does not hold images for all of Gujarat. */
const DISTRICTS = ["Ahmedabad", "Vadodara", "Surat", "Gandhinagar", "Rajkot"];
/** Images kept per project, cover included. Pages are read in order until this many are found or the PDF ends. */
const MAX_IMAGES = 10;
/** Images whose shorter side is under this are the seal, logos or icons. */
const MIN_SOURCE_SIDE = 800;
const WEBP_QUALITY = 75;
/**
 * A card-size (640 px) WebP under this many bytes is a blank panel: one flat colour with at most a thin edge. Those
 * come out near 1.5 KB; the plainest real image (a logo on a white page) near 30 KB.
 */
const BLANK_CARD_BYTES = 4096;
const R2_KEYS = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL"] as const;

type Raw = { width: number; height: number; kind: number; data?: Uint8ClampedArray | Uint8Array; bitmap?: unknown };
type Canvas = import("@napi-rs/canvas").Canvas;

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const li = args.indexOf("--limit");
  const limit = li >= 0 ? Number(args[li + 1]) : undefined;
  const ci = args.indexOf("--concurrency");
  const concurrency = ci >= 0 ? Math.max(1, Number(args[ci + 1]) || DEFAULT_CONCURRENCY) : DEFAULT_CONCURRENCY;
  const ids = args.filter((a, i) => /^\d+$/.test(a) && !["--limit", "--concurrency"].includes(args[i - 1])).map(Number);
  const di = args.indexOf("--district");
  const picked = di >= 0 ? (args[di + 1] ?? "").split(",").map((d) => d.trim()).filter(Boolean) : DISTRICTS;
  const districts = picked.length === 1 && picked[0].toLowerCase() === "all" ? undefined : picked;

  const missing = R2_KEYS.filter((k) => !process.env[k]);
  if (!dryRun && missing.length) {
    console.log(`Brochure images skipped: set ${missing.join(", ")} in apps/server/.env to upload them.`);
    return;
  }

  const { closeDb, db } = await import("../packages/db/src/index.ts");
  const { projectImageRows, projectsNeedingBrochureImage, saveBrochureImages } = await import(
    "../packages/api/src/rera/store.ts"
  );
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
    } else return null; // 1-bit images are masks and line art
    ctx.putImageData(out, 0, 0);
    return c;
  };


  const wait = (attempt: number) => new Promise((r) => setTimeout(r, RETRY_BASE_MS * 2 ** (attempt - 1)));

  async function download(uid: string): Promise<Uint8Array | null> {
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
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
        if (attempt === ATTEMPTS) {
          console.warn(`  download failed after ${ATTEMPTS} tries: ${(e as Error).message}`);
          return null;
        }
        await wait(attempt);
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

  /** Up to MAX_IMAGES images, page by page, encoded at every size their kind keeps; the first is the cover. */
  async function collect(pdf: Uint8Array): Promise<Found[]> {
    const task = pdfjs.getDocument({ data: pdf, verbosity: 0 });
    const doc = await task.promise;
    const found: Found[] = [];
    try {
      for (let n = 1; n <= doc.numPages && found.length < MAX_IMAGES; n++) {
        const page = await doc.getPage(n);
        const ops = await page.getOperatorList();
        const seen = new Set<string>();
        for (let i = 0; i < ops.fnArray.length && found.length < MAX_IMAGES; i++) {
          if (ops.fnArray[i] !== pdfjs.OPS.paintImageXObject) continue;
          const name = ops.argsArray[i][0] as string;
          // "g_…" objects are shared across pages: GujRERA's seal, the developer's logo. Never wanted.
          if (name.startsWith("g_") || seen.has(name)) continue;
          seen.add(name);
          const img = await new Promise<Raw | null>((r) => page.objs.get(name, r as never));
          if (!img || Math.min(img.width, img.height) < MIN_SOURCE_SIDE) continue;
          const c = toCanvas(img);
          if (!c) continue;
          const card = await encode(c, WIDTHS.card);
          if (card.body.length < BLANK_CARD_BYTES) continue;
          const kind = found.length ? "gallery" : "cover";
          const full = await encode(c, WIDTHS.full);
          const hash = createHash("sha256").update(full.body).digest("hex").slice(0, 16);
          // The same picture can sit on two pages.
          if (found.some((f) => f.hash === hash)) continue;
          const files: Found["files"] = { full: full.body };
          files.card = card.body;
          if ((SIZES_FOR[kind] as readonly Size[]).includes("thumb")) files.thumb = (await encode(c, WIDTHS.thumb)).body;
          found.push({ kind, hash, page: n, width: full.width, height: full.height, files });
        }
        page.cleanup();
      }
      return found;
    } finally {
      await task.destroy();
    }
  }

  /**
   * Delete the files in the project's folder that no `project_image` row points to: images of an earlier brochure,
   * or of earlier encoder settings (the name is a hash of the bytes, so those got new names). Returns how many.
   */
  async function prune(projectId: number): Promise<number> {
    const keep = new Set(
      (await projectImageRows(projectId)).flatMap((r) => r.sizes.map((size) => imageKey(projectId, r.kind, r.hash, size as Size))),
    );
    const base = `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${process.env.R2_BUCKET}`;
    const stale: string[] = [];
    let token = "";
    do {
      const q = new URLSearchParams({ "list-type": "2", prefix: `projects/${projectId}/` });
      if (token) q.set("continuation-token", token);
      const res = await r2Fetch(`${base}?${q}`);
      const xml = await res.text();
      if (!res.ok) throw new Error(`R2 list answered ${res.status}: ${xml.slice(0, 200)}`);
      for (const [, key] of xml.matchAll(/<Key>([^<]+)<\/Key>/g)) if (!keep.has(key)) stale.push(key);
      token = xml.match(/<NextContinuationToken>([^<]+)</)?.[1] ?? "";
    } while (token);
    for (const key of stale) {
      const res = await r2Fetch(`${base}/${key}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) throw new Error(`R2 delete answered ${res.status}`);
    }
    return stale.length;
  }

  /** An R2 request, tried again when the connection fails or R2 answers 429 or 5xx. */
  async function r2Fetch(url: string, init?: RequestInit): Promise<Response> {
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await r2!.fetch(url, init);
        if ((res.status === 429 || res.status >= 500) && attempt < ATTEMPTS) {
          await wait(attempt);
          continue;
        }
        return res;
      } catch (e) {
        if (attempt === ATTEMPTS) throw e;
        await wait(attempt);
      }
    }
  }

  async function upload(key: string, body: Buffer): Promise<void> {
    const url = `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${process.env.R2_BUCKET}/${key}`;
    const res = await r2Fetch(url, {
      method: "PUT",
      body: new Uint8Array(body),
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
    });
    if (!res.ok) throw new Error(`R2 answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }

  let notDownloaded = 0;
  let failed = 0;
  let found = 0;
  let none = 0;
  try {
    const { todo, total, done: before } = await projectsNeedingBrochureImage({ ids, limit, districts });
    if (!ids.length) {
      const fmt = (n: number) => n.toLocaleString("en-IN");
      console.log(`districts: ${districts?.join(", ") ?? "all"}`);
      console.log(
        `${fmt(total)} active projects with a brochure · ${fmt(before)} done · ${fmt(total - before)} left`,
      );
    }
    console.log(
      `${todo.length} brochures to look at, ${concurrency} at a time${dryRun ? ", dry run: nothing uploaded or saved" : ""}`,
    );
    let queue = todo;
    let next = 0;
    let done = 0;
    const startedAt = Date.now();
    const retryLater: typeof todo = [];
    async function worker() {
      while (next < queue.length) {
        const { id, brochureUid } = queue[next++];
        const pdf = await download(brochureUid);
        if (!pdf) {
          retryLater.push({ id, brochureUid });
          console.log(`project ${id}: brochure not downloaded${queue === todo ? ", will try again at the end" : ""}`);
          continue;
        }
        try {
          const images = await collect(pdf);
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
          // Only once the new rows are saved, so a failed run never leaves rows pointing at deleted files.
          const removed = dryRun ? 0 : await prune(id);
          if (images.length) found++;
          else none++;
          console.log(
            `project ${id}: ${images.length ? `${images.length} image${images.length > 1 ? "s" : ""}, ${Math.round(bytes / 1024)} KB` : "no image in the brochure"}${removed ? `, ${removed} old files removed` : ""}`,
          );
        } catch (e) {
          failed++;
          const err = e as Error;
          console.warn(`project ${id} failed: ${(err.cause as Error | undefined)?.message || err.message || String(e)}`);
          console.warn(err.stack?.split("\n").slice(1, 3).join("\n") ?? "");
        }
        if (++done % 25 === 0) {
          const each = (Date.now() - startedAt) / done;
          console.log(`${done}/${todo.length} · about ${Math.round((each * (todo.length - done)) / 60_000)} min left`);
        }
      }
    }
    await Promise.all(Array.from({ length: concurrency }, worker));
    // One more pass over the downloads that failed, once GujRERA has had a minute to recover.
    if (retryLater.length) {
      console.log(`\ntrying ${retryLater.length} brochures that did not download again in ${SECOND_PASS_WAIT_MS / 1000} s`);
      await new Promise((r) => setTimeout(r, SECOND_PASS_WAIT_MS));
      queue = retryLater.splice(0);
      next = 0;
      await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, worker));
    }
    notDownloaded = retryLater.length;
    console.log(
      `\nDone: ${found} with images, ${none} without${notDownloaded ? `, ${notDownloaded} not downloaded (run again to retry)` : ""}${failed ? `, ${failed} failed (see above)` : ""}`,
    );
    if (!dryRun && found + none) await compactTables(db.$client, COMPACT_TABLES.images);
    // Only downloads are worth retrying: a brochure that failed to process fails the same way again.
    if (notDownloaded && args.includes("--retry-exit")) process.exitCode = 75;
  } finally {
    await closeDb();
  }
}

await main();
