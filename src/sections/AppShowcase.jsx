import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CONTENT } from "../content/content.js";
import { useStoppable } from "../components/ui/useStoppable.js";
import { Rails } from "../components/visuals/Rails.jsx";
import { isPaused, subscribeToPause } from "../sensory/pause.js";
import { isMotionReduced, subscribeToMotionPreference } from "../sensory/tokens.js";
import { BLOCK, ENVELOPE } from "../app/ui.js";

// A demo é desenhada na largura de um celular e encolhe até caber no aparelho.
const PHONE_WIDTH = 390;
const PREVIEW_URL = "/workout-preview/index.html#/anotar/treino";

const serverSnapshot = () => false;

/** @param {HTMLIFrameElement|null} frame */
function startPreview(frame) {
  frame?.contentWindow?.postMessage("lithium-workout-preview-init", window.location.origin);
}

/**
 * A ficha e o piloto originais são arquivos estáticos da landing, em `public/workout-preview`.
 * O quadro mantém os estilos e a rolagem interna da ficha separados da página.
 * @param {{canPlay: boolean}} props - Liga apenas o roteiro, que roda dentro da ficha.
 * @returns {JSX.Element} A ficha original no quadro.
 */
function DemoAnimation({ canPlay }) {
  const frame = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    // O documento pode ter carregado antes da hidratação da landing.
    if (canPlay) startPreview(frame.current);
  }, [canPlay]);

  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setScale(contentRect.width / PHONE_WIDTH),
    );
    observer.observe(frame.current.parentElement);
    return () => observer.disconnect();
  }, []);

  return (
    <iframe
      ref={frame}
      src={PREVIEW_URL}
      loading="lazy"
      onLoad={(event) => {
        if (canPlay) startPreview(event.currentTarget);
      }}
      title="Animação do Treino A"
      aria-hidden="true"
      tabIndex={-1}
      inert
      className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
      style={{
        width: PHONE_WIDTH,
        height: `${100 / scale}%`,
        transform: `scale(${scale})`,
      }}
    />
  );
}

/**
 * O app por dentro: a ficha fica visível mesmo com a reprodução pausada.
 * @returns {JSX.Element} A seção do app, sem texto visível.
 */
export function AppShowcase() {
  const root = useRef(null);
  const { isInView } = useStoppable(root);
  const isPausedNow = useSyncExternalStore(subscribeToPause, isPaused, serverSnapshot);
  const isReduced = useSyncExternalStore(
    subscribeToMotionPreference,
    isMotionReduced,
    serverSnapshot,
  );
  const canPlay = !isPausedNow && !isReduced;

  return (
    <section ref={root} id="app" className={`${BLOCK} isolate`} aria-labelledby="demo-title">
      <Rails isRunning={isInView} />
      <div className={`${ENVELOPE} relative z-1`}>
        <h2 id="demo-title" className="sr-only">
          {CONTENT.demo.title}
        </h2>
        {/* Os trilhos das pontas correm nas bordas da coluna: no celular, o aparelho fica 24px para dentro deles. */}
        <div
          role="img"
          aria-label={CONTENT.demo.animation}
          className="mx-auto w-[calc(100%-var(--space-7))] max-w-102 rounded-[36px] border border-line-strong bg-surface-1 p-2 shadow-2xl"
        >
          <div className="relative aspect-[390/844] max-h-[75svh] w-full overflow-hidden rounded-[28px] bg-void">
            <DemoAnimation key={canPlay ? "playing" : "still"} canPlay={canPlay} />
          </div>
        </div>
      </div>
    </section>
  );
}
