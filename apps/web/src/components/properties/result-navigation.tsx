import { useEffect, useRef } from "react";

// Save only when leaving through a project link. Each result set owns its position.
export function ResultNavigation({ scope, length, more, load, busy }: {
  scope: string; length: number; more: boolean; load: () => void; busy: boolean;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const pending = useRef<{ top: number; length: number } | null>(null);
  useEffect(() => {
    let node = anchor.current?.parentElement;
    while (node && !/(auto|scroll)/.test(getComputedStyle(node).overflowY)) node = node.parentElement;
    if (!node) return;
    const box = node;
    const key = "niveshghar:back:" + scope;
    pending.current = null;
    try {
      const data = JSON.parse(sessionStorage.getItem(key) ?? "null");
      if (data && Date.now() - data.at < 3600000) pending.current = data;
    } catch { /* Optional session history. */ }
    const save = (e: MouseEvent) => {
      if (e.ctrlKey || e.shiftKey || e.metaKey || !(e.target instanceof Element)) return;
      const link = e.target.closest('a[href^="/projects/"]');
      if (!link || (box.contains(link) && location.pathname === "/search")) return;
      try {
        sessionStorage.setItem(key, JSON.stringify({ top: box.scrollTop, length: Number(anchor.current?.dataset.length), at: Date.now() }));
      } catch { /* Optional session history. */ }
    };
    const keys = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !["j", "k"].includes(e.key)) return;
      if (document.querySelector('[role="dialog"], [role="listbox"]') ||
        (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable=true], [role=combobox]"))) return;
      const links = Array.from(box.querySelectorAll<HTMLAnchorElement>('li a[href^="/projects/"]')).filter((a) => a.offsetWidth);
      if (!links.length) return;
      const current = links.findIndex((a) => a === document.activeElement);
      const next = current < 0 ? 0 : Math.max(0, Math.min(links.length - 1, current + (e.key === "j" ? 1 : -1)));
      e.preventDefault();
      links[next]?.focus({ preventScroll: true });
      links[next]?.scrollIntoView({ block: "center" });
    };
    document.addEventListener("click", save, true);
    document.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("click", save, true);
      document.removeEventListener("keydown", keys);
    };
  }, [scope]);
  useEffect(() => {
    const data = pending.current;
    if (!data || busy || !length) return;
    if (length < data.length && more) { load(); return; }
    const frame = window.setTimeout(() => {
      let node = anchor.current?.parentElement;
      while (node && !/(auto|scroll)/.test(getComputedStyle(node).overflowY)) node = node.parentElement;
      if (!node || !node.clientHeight) return;
      node.scrollTop = data.top;
      // Strict Mode mounts effects twice. Consume the position only after restoring it.
      try { sessionStorage.removeItem("niveshghar:back:" + scope); } catch { /* Optional history. */ }
      pending.current = null;
    }, 80);
    return () => clearTimeout(frame);
  }, [length, more, load, busy, scope]);
  return <span ref={anchor} data-length={length} className="sr-only">J and K move between projects. Enter opens a project.</span>;
}
