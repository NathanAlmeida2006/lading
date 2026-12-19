import { isPaused, subscribeToPause } from "../../sensory/pause.js";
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
    const shouldPlay = isVisible && !document.hidden && !isPaused() && !isMotionReduced();
    if (isPlaying === shouldPlay) return;
    isPlaying = shouldPlay;
    onChange(shouldPlay);
  };
  const observer = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    update();
  });
  observer.observe(preview);
  document.addEventListener("visibilitychange", update);
  const cancelPause = subscribeToPause(update);
  const cancelPreference = subscribeToMotionPreference(update);
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", update);
    cancelPause();
    cancelPreference();
  };
}
