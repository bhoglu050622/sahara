/** Synchronous STOP: pause ambient media and mark the document (INTEGRATION.md §7). */
export function activateSafetyStop(): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.safety = "stop";
  for (const v of document.querySelectorAll("video")) {
    try {
      v.pause();
    } catch {
      /* ignore */
    }
  }
}

export function clearSafetyStop(): void {
  if (typeof document === "undefined") return;
  delete document.documentElement.dataset.safety;
}