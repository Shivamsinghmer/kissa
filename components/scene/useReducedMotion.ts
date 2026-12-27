import { useSyncExternalStore } from "react";

let preference: MediaQueryList | undefined;
function media() {
  return (preference ??= window.matchMedia("(prefers-reduced-motion: reduce)"));
}

function subscribe(update: () => void) {
  const query = media();
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => media().matches, () => true);
}
