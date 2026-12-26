"use client";

import { Button } from "@niveshghar/ui/components/button";
import { ChevronLeftIcon, ChevronRightIcon, MaximizeIcon, MinimizeIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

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
  const strip = useRef<HTMLDivElement>(null);
  const pageRef = useRef(0);
  const target = useRef(1);
  const tick = useRef(0);
  const anchor = useRef<{ slide: HTMLElement; x: number; y: number; left: number; top: number } | null>(null);

  // Sample the point under the fingers once per display frame. Keep it in place as the page grows.
  const requestZoom = (value: number, x?: number, y?: number, dx = 0, dy = 0) => {
    target.current = clampZoom(value);
    cancelAnimationFrame(tick.current);
    tick.current = requestAnimationFrame(() => {
      const slide = strip.current?.children[pageRef.current] as HTMLElement | undefined;
      const paper = slide?.firstElementChild;
      if (slide && paper) {
        const bounds = slide.getBoundingClientRect();
        const rect = paper.getBoundingClientRect();
        const left = x ?? bounds.left + bounds.width / 2;
        const top = y ?? bounds.top + bounds.height / 2;
        if (rect.width && rect.height) {
          anchor.current = { slide, x: (left - dx - rect.left) / rect.width,
            y: (top - dy - rect.top) / rect.height, left, top };
        }
      }
      setZoom(target.current);
    });
  };
  useLayoutEffect(() => {
    const point = anchor.current;
    anchor.current = null;
    const rect = point?.slide.firstElementChild?.getBoundingClientRect();
    if (!point || !rect) return;
    point.slide.scrollLeft += rect.left + point.x * rect.width - point.left;
    point.slide.scrollTop += rect.top + point.y * rect.height - point.top;
  }, [zoom]);

  const zoomBy = (d: 1 | -1) => {
    const z = target.current;
    requestZoom(d > 0 ? (ZOOMS.find((x) => x > z + 0.01) ?? z)
      : ([...ZOOMS].reverse().find((x) => x < z - 0.01) ?? z));
  };

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    let span = 0;
    let lastX = 0;
    let lastY = 0;
    let gesture = 0;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      if (span || gesture) return;
      const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      requestZoom(target.current * Math.exp(-pixels / 100), e.clientX, e.clientY);
    };
    const touch = (e: TouchEvent) => {
      if (e.touches.length !== 2) {
        span = 0;
        return;
      }
      const [a, b] = [e.touches[0], e.touches[1]];
      const next = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const x = (a.clientX + b.clientX) / 2;
      const y = (a.clientY + b.clientY) / 2;
      if (e.type === "touchmove" && span && next) {
        if (e.cancelable) e.preventDefault();
        requestZoom(target.current * next / span, x, y, x - lastX, y - lastY);
      }
      span = next;
      lastX = x;
      lastY = y;
    };
    // Safari also emits gesture events for touchscreen pinches. Handle each gesture only once.
    const onGestureStart = (e: Event) => {
      e.preventDefault();
      gesture = 1;
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      const { scale, clientX, clientY } = e as MouseEvent & { scale: number };
      if (!span && gesture && scale > 0) requestZoom(target.current * scale / gesture, clientX, clientY);
      gesture = scale;
    };
    const onGestureEnd = () => { gesture = 0; };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", touch, { passive: true });
    el.addEventListener("touchmove", touch, { passive: false });
    el.addEventListener("touchend", touch);
    el.addEventListener("touchcancel", touch);
    el.addEventListener("gestureend", onGestureEnd);
    el.addEventListener("gesturestart", onGestureStart);
    el.addEventListener("gesturechange", onGestureChange);
    return () => {
      cancelAnimationFrame(tick.current);
      el.removeEventListener("touchcancel", touch);
      el.removeEventListener("gestureend", onGestureEnd);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", touch);
      el.removeEventListener("touchmove", touch);
      el.removeEventListener("touchend", touch);
      el.removeEventListener("gesturestart", onGestureStart);
      el.removeEventListener("gesturechange", onGestureChange);
    };
  }, [doc]);
  const frame = useRef<HTMLDivElement>(null);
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
      target.current = 1;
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
          else if (e.key === "0") requestZoom(1);
          else return;
          e.preventDefault();
        }}
      >
        {doc && box
          ? Array.from({ length: count }, (_, i) => (
              <div key={i} className="flex h-full w-full shrink-0 snap-center overflow-auto [scrollbar-width:none] [overflow-anchor:none]">
                {Math.abs(i - page) <= 1 && (
                  <Page doc={doc} n={i + 1} box={box} zoom={zoom} active={i === page} />
                )}
              </div>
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
          onClick={() => requestZoom(1)}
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

/** Scale the last completed canvas immediately. Only redraw the active page at high resolution after zoom settles. */
function Page({ doc, n, box, zoom, active }: {
  doc: PDFDocumentProxy; n: number; box: Box; zoom: number; active: boolean;
}) {
  const surface = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(0);
  const width = Math.min(box.w, box.h * ratio);
  const height = ratio ? width / ratio : 0;
  const resolution = active ? zoom : 1;

  useEffect(() => {
    let cancelled = false;
    let task: RenderTask | undefined;
    const draw = async () => {
      const p = await doc.getPage(n);
      if (cancelled) return;
      const base = p.getViewport({ scale: 1 });
      setRatio(base.width / base.height);
      const fit = Math.min(box.w / base.width, box.h / base.height);
      const scale = Math.min(fit * resolution * (window.devicePixelRatio || 1),
        Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height)));
      const viewport = p.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      task = p.render({ canvas, viewport });
      await task.promise;
      if (!cancelled) surface.current?.replaceChildren(canvas);
    };
    const timer = setTimeout(() => {
      void draw().catch(() => {
        if (!cancelled && surface.current && !surface.current.firstChild) {
          surface.current.textContent = "Could not render this page. Use Download.";
        }
      });
    }, surface.current?.firstChild ? PINCH_SETTLE_MS : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      task?.cancel();
    };
  }, [doc, n, box, resolution]);

  return (
    <div className="m-auto shrink-0 overflow-clip shadow-sm" style={{ width: width * zoom, height: height * zoom }}>
      <div ref={surface} role="img" aria-label={`Page ${n}`} className="origin-top-left bg-white"
        style={{ width, height, transform: `scale(${zoom})` }} />
    </div>
  );
}
