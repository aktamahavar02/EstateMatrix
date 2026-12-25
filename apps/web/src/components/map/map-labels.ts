import type L from "leaflet";

// Move the text only, keeping each marker at its actual coordinate. Price
// buttons remain clickable even when project names have to yield space.
export function arrangeLabels(map: L.Map) {
  const root = map.getContainer();
  const prices = Array.from(root.querySelectorAll<HTMLElement>(".map-price-tag"));
  const names = Array.from(root.querySelectorAll<HTMLElement>(".map-pin-label"));
  const labels = [...prices, ...names];
  if (labels.length < 1) return;
  for (const el of labels) {
    el.style.translate = "";
    el.style.visibility = "";
  }
  const bounds = root.getBoundingClientRect();
  const boxes = labels.map(el => el.getBoundingClientRect());
  const occupied: { left: number; right: number; top: number; bottom: number }[] = [];
  boxes.forEach((box, i) => {
    if (box.right < bounds.left || box.left > bounds.right ||
        box.bottom < bounds.top || box.top > bounds.bottom) return;
    const el = labels[i]!;
    const price = i < prices.length;
    const options = price ? [0, -22, 22, -44, 44] : [0, 15];
    for (const dy of options) {
      const top = box.top + dy;
      const bottom = box.bottom + dy;
      if (top < bounds.top || bottom > bounds.bottom) continue;
      if (occupied.some(b => b.left < box.right + 4 && b.right > box.left - 4 &&
          b.top < bottom + 2 && b.bottom > top - 2)) continue;
      occupied.push({ left: box.left, right: box.right, top, bottom });
      if (dy) el.style.translate = "0 " + dy + "px";
      return;
    }
    if (!price) el.style.visibility = "hidden";
  });
}
