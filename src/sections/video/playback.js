import {
  isCheckoutOpen,
  isPaused,
  subscribeToCheckout,
  subscribeToPause,
} from "../../sensory/pause.js";
import { isMotionReduced, subscribeToMotionPreference } from "../../sensory/tokens.js";

/**
 * Observa se a prévia pode se mover: o palco precisa estar visível e a aba ativa,
 * e as preferências de movimento do sistema e da página continuam valendo.
 * @param {Element} preview - A caixa da prévia.
 * @param {(shouldPlay: boolean) => void} onChange - Chamado quando a reprodução muda.
 * @returns {() => void} Desliga a vigia.
 */
export function watchPlayback(preview, onChange) {
  if (typeof IntersectionObserver === "undefined") return () => {};
  let isVisible = false;
  let isPlaying = false;
  const update = () => {
    const shouldPlay =
      isVisible && !document.hidden && !isCheckoutOpen() && !isPaused() && !isMotionReduced();
    if (isPlaying === shouldPlay) return;
    isPlaying = shouldPlay;
    onChange(shouldPlay);
  };
  // O contato de borda em #oferta não é área útil. Só reentra após recuperar 1% do palco.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        isVisible = entry.isIntersecting && entry.intersectionRatio >= (isVisible ? 0.001 : 0.01);
      }
      update();
    },
    { rootMargin: "-1px 0px", threshold: [0.001, 0.01] },
  );
  observer.observe(preview);
  document.addEventListener("visibilitychange", update);
  const cancelCheckout = subscribeToCheckout(update);
  const cancelPause = subscribeToPause(update);
  const cancelPreference = subscribeToMotionPreference(update);
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", update);
    cancelCheckout();
    cancelPause();
    cancelPreference();
  };
}
