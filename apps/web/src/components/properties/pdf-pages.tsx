"use client";

import { Button } from "@niveshghar/ui/components/button";
import { ChevronLeftIcon, ChevronRightIcon, MaximizeIcon, MinimizeIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { useEffect, useRef, useState } from "react";

type Box = { w: number; h: number };

/** Zoom button steps, as multiples of the fitted page; pinching can stop anywhere between the ends. */
const ZOOMS = [1, 1.25, 1.5, 2, 3];
const clampZoom = (z: number) => Math.max(ZOOMS[0], Math.min(ZOOMS[ZOOMS.length - 1], z));
/** A pinch redraws the pages once it pauses this long, not on every event. */
const PINCH_SETTLE_MS = 120;
/** Canvas pixels per page at most: browsers refuse (or blank) much larger canvases, mobile ones first. */
const MAX_CANVAS_PIXELS = 16_000_000;

/**
 * A PDF as pages side by side, one at a time, turned left and right (buttons, arrow keys, swipe or trackpad).
 * Brochures are landscape, so this reads better than the browser viewer's top-to-bottom scroll. pdf.js loads only
 * when a PDF is shown, and only the page in view and its neighbours are drawn.
 */
export function PdfPages({ url, title, className }: { url: string; title: string; className: string }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [zoom, setZoom] = useState(1);
  const zoomBy = (d: 1 | -1) =>
    setZoom((z) =>
      d > 0 ? (ZOOMS.find((x) => x > z + 0.01) ?? z) : ([...ZOOMS].reverse().find((x) => x < z - 0.01) ?? z),
    );

  // Pinch: two fingers on touch screens, a trackpad pinch (wheel + ctrlKey in Chrome, Edge and Firefox; gesture
  // events in Safari). Listeners are non-passive so the browser does not zoom the whole page instead.
  const zoomRef = useRef(1);
  zoomRef.current = zoom;
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    let pending = zoomRef.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scaleBy = (f: number) => {
      pending = clampZoom(pending * f);
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = undefined;
        setZoom(pending);
      }, PINCH_SETTLE_MS);
    };
    // Start from the drawn zoom, unless a pinch is still settling (its zoom is not drawn yet).
    const begin = () => {
      if (!timer) pending = zoomRef.current;
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      begin();
      scaleBy(Math.exp(-e.deltaY / 100));
    };
    let span = 0;
    const spanOf = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        begin();
        span = spanOf(e.touches);
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !span) return;
      e.preventDefault();
      const next = spanOf(e.touches);
      scaleBy(next / span);
      span = next;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) span = 0;
    };
    let gesture = 1;
    const onGestureStart = (e: Event) => {
      e.preventDefault();
      begin();
      gesture = 1;
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      const scale = (e as Event & { scale: number }).scale;
      scaleBy(scale / gesture);
      gesture = scale;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("gesturestart", onGestureStart);
    el.addEventListener("gesturechange", onGestureChange);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("gesturestart", onGestureStart);
      el.removeEventListener("gesturechange", onGestureChange);
    };
  }, [doc]);
  const strip = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  // The page in view, for keeping it in view when the strip resizes (scrollLeft is in pixels, pages are not).
  const pageRef = useRef(0);
  const [full, setFull] = useState(false);
  // iPhone Safari has no element fullscreen: no button there.
  const [canFull, setCanFull] = useState(false);
  useEffect(() => {
    setCanFull(document.fullscreenEnabled);
    const onChange = () => setFull(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      const task = pdfjs.getDocument({ url });
      destroy = () => void task.destroy();
      try {
        const d = await task.promise;
        if (!cancelled) setDoc(d);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      destroy?.();
      setDoc(null);
      setPage(0);
      pageRef.current = 0;
      setZoom(1);
    };
  }, [url]);

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setBox({ w: el.clientWidth, h: el.clientHeight });
      el.scrollLeft = pageRef.current * el.clientWidth;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [doc]);

  const count = doc?.numPages ?? 0;
  const go = (to: number) => {
    const el = strip.current;
    if (!el || !count) return;
    const i = Math.max(0, Math.min(count - 1, to));
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frame.current?.requestFullscreen().then(() => strip.current?.focus());
  };

  if (failed) return <p className="text-sm text-muted-foreground">This file could not be shown. Use Download.</p>;
  return (
    <div ref={frame} className={`flex flex-col gap-2 ${full ? "h-full bg-background p-3" : ""}`}>
      <div
        ref={strip}
        role="region"
        aria-label={`${title}, page ${page + 1} of ${count || "…"}`}
        tabIndex={0}
        className={`${full ? "min-h-0 flex-1" : className} flex touch-pan-x touch-pan-y snap-x snap-mandatory overflow-x-auto overflow-y-hidden rounded-md border bg-muted/40 outline-none focus-visible:ring-2 focus-visible:ring-ring`}
        onScroll={(e) => {
          const el = e.currentTarget;
          pageRef.current = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
          setPage(pageRef.current);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(page + 1);
          else if (e.key === "ArrowLeft") go(page - 1);
          else if (e.key === "f" && canFull) toggleFull();
          else if (e.key === "+" || e.key === "=") zoomBy(1);
          else if (e.key === "-") zoomBy(-1);
          else if (e.key === "0") setZoom(1);
          else return;
          e.preventDefault();
        }}
      >
        {doc && box
          ? Array.from({ length: count }, (_, i) => (
              <Page key={i} doc={doc} n={i + 1} box={box} zoom={zoom} near={Math.abs(i - page) <= 1} />
            ))
          : null}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="icon-sm" variant="outline" aria-label="Previous page" disabled={page <= 0} onClick={() => go(page - 1)}>
          <ChevronLeftIcon />
        </Button>
        <span className="min-w-24 text-center text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {count ? `Page ${page + 1} of ${count}` : "Opening…"}
        </span>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label="Next page"
          disabled={!count || page >= count - 1}
          onClick={() => go(page + 1)}
        >
          <ChevronRightIcon />
        </Button>
        <span className="mx-1 h-5 w-px bg-border" aria-hidden />
        <Button size="icon-sm" variant="outline" aria-label="Zoom out" disabled={zoom <= ZOOMS[0]} onClick={() => zoomBy(-1)}>
          <ZoomOutIcon />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="min-w-14 tabular-nums"
          title="Fit page"
          aria-label={`Zoom ${Math.round(zoom * 100)}%, fit page`}
          onClick={() => setZoom(1)}
        >
          {Math.round(zoom * 100)}%
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label="Zoom in"
          disabled={zoom >= ZOOMS[ZOOMS.length - 1]}
          onClick={() => zoomBy(1)}
        >
          <ZoomInIcon />
        </Button>
        {canFull && (
          <Button
            size="icon-sm"
            variant="outline"
            aria-label={full ? "Exit full screen" : "Full screen"}
            title={full ? "Exit full screen (Esc)" : "Full screen"}
            onClick={toggleFull}
          >
            {full ? <MinimizeIcon /> : <MaximizeIcon />}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * One page, fitted inside the strip times the zoom, drawn sharp for the screen's pixel ratio, only while near the
 * view. A zoomed page scrolls inside its slide.
 */
function Page({ doc, n, box, zoom, near }: { doc: PDFDocumentProxy; n: number; box: Box; zoom: number; near: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    let task: RenderTask | undefined;
    doc.getPage(n).then((p) => {
      const c = canvas.current;
      if (cancelled || !c) return;
      const base = p.getViewport({ scale: 1 });
      const css = Math.min(box.w / base.width, box.h / base.height) * zoom;
      const sharp = Math.min(window.devicePixelRatio || 1, Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height)) / css);
      const viewport = p.getViewport({ scale: css * sharp });
      c.width = Math.floor(viewport.width);
      c.height = Math.floor(viewport.height);
      c.style.width = `${Math.floor(base.width * css)}px`;
      c.style.height = `${Math.floor(base.height * css)}px`;
      task = p.render({ canvas: c, viewport });
      task.promise.catch(() => {}); // cancelled when the page leaves the view mid-draw
    });
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, n, box, zoom, near]);

  return (
    // m-auto, not justify-center: a centred box wider than its slide would clip its left edge out of scroll reach.
    <div className="flex h-full w-full shrink-0 snap-center overflow-auto">
      <canvas ref={canvas} aria-label={`Page ${n}`} className="m-auto shrink-0 bg-white shadow-sm" />
    </div>
  );
}
