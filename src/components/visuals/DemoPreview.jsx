import { useEffect, useRef, useState } from "react";

import { isCheckoutOpen, subscribeToCheckout } from "../../sensory/pause.js";

// A ficha de treino usa largura fixa para manter a mesma composição dentro do aparelho.
const PHONE_WIDTH = 390;
const PREVIEW_PAGE = "/workout-preview/index.html";
const SCENES = {
  workout: { route: "#/anotar/treino", title: "Animação do Treino A" },
  tracks: { route: "#/trilha/hipertrofia", title: "Animação das trilhas do Lithium" },
};

/** @param {HTMLIFrameElement|null} frame */
function syncPreview(frame) {
  const action = isCheckoutOpen() ? "pause" : "init";
  frame?.contentWindow?.postMessage(`lithium-workout-preview-${action}`, window.location.origin);
}

/**
 * A cópia local da demo mantém os estilos e a rolagem de cada tela separados da página.
 * @param {{scene: keyof typeof SCENES, canPlay: boolean}} props - Tela inicial e permissão para rodar o piloto.
 * @returns {JSX.Element} A tela da demo no quadro.
 */
export function DemoPreview({ scene, canPlay }) {
  const { route, title } = SCENES[scene];
  const isWorkout = scene === "workout";
  const frame = useRef(/** @type {HTMLIFrameElement|null} */ (null));
  const [scale, setScale] = useState(1);
  const [loadedRoute, setLoadedRoute] = useState("");
  const reveal = isWorkout
    ? ""
    : `motion-safe:transition-opacity motion-safe:duration-(--motion-fast) ${loadedRoute === route ? "opacity-100" : "opacity-0"}`;

  useEffect(() => {
    // O documento pode ter carregado antes da hidratação da landing.
    if (!canPlay) return;
    const sync = () => syncPreview(frame.current);
    sync();
    return subscribeToCheckout(sync);
  }, [canPlay]);

  useEffect(() => {
    if (!isWorkout) return;
    const screen = frame.current?.parentElement;
    if (!screen) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      const { width } = contentRect;
      if (width > 0) setScale(Math.abs(width - PHONE_WIDTH) < 0.5 ? 1 : width / PHONE_WIDTH);
    });
    observer.observe(screen);
    return () => observer.disconnect();
  }, [isWorkout]);

  return (
    <iframe
      ref={frame}
      src={`${PREVIEW_PAGE}${route}`}
      loading="lazy"
      onLoad={(event) => {
        if (!isWorkout) setLoadedRoute(route);
        if (canPlay) syncPreview(event.currentTarget);
      }}
      title={title}
      aria-hidden="true"
      tabIndex={-1}
      inert
      className={`pointer-events-none absolute top-0 left-0 size-full origin-top-left border-0 ${reveal}`}
      style={
        isWorkout
          ? {
              width: PHONE_WIDTH,
              height: `${100 / scale}%`,
              transform: scale === 1 ? undefined : `scale(${scale})`,
            }
          : undefined
      }
    />
  );
}
