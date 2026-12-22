const KEY = "niveshghar:recent";

export function readRecent(): number[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(data) ? data.filter((id) => Number.isInteger(id) && id > 0).slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function rememberProject(id: number) {
  try {
    localStorage.setItem(KEY, JSON.stringify([id, ...readRecent().filter((item) => item !== id)].slice(0, 20)));
  } catch {
    // Browsing works even when local history is disabled.
  }
}

export function clearRecent() {
  localStorage.removeItem(KEY);
}
