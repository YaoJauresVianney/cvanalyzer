import { useEffect, useRef } from "react";

/** À l'arrivée sur un écran, remonte en haut et annonce cet élément aux lecteurs d'écran. */
export function useFocusInitial<T extends HTMLElement>(actif = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!actif) return;
    scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, [actif]);
  return ref;
}
