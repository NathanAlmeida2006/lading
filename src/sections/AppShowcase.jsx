import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CONTENT } from "../content/content.js";
import { DEMO_ORIGIN } from "../infra/config.js";
import { useStoppable } from "../components/ui/useStoppable.js";
import { Rails } from "../components/visuals/Rails.jsx";
import { isPaused, subscribeToPause } from "../sensory/pause.js";
import { isMotionReduced, subscribeToMotionPreference } from "../sensory/tokens.js";
import { BLOCK, ENVELOPE } from "../app/ui.js";

// A demo é desenhada na largura de um celular e encolhe até caber no aparelho.
const PHONE_WIDTH = 390;

const serverSnapshot = () => false;

// A ficha parada: aparece enquanto a demo carrega e é o que fica se ela não abrir ou se o visitante não quer movimento.
const poster = (
  <img
    src="/images/app-treino.webp"
    alt=""
    width="780"
    height="3900"
    loading="lazy"
    className="h-auto w-full"
  />
);

/**
 * A demo de verdade se usando sozinha (o piloto mora em app-demo, `src/demo/autopilot.ts`). Ninguém a toca: sem receber
 * dedo, roda nem teclado, ela não prende a rolagem da página.
 * @returns {JSX.Element} O quadro, invisível até a demo avisar que está pronta.
 */
function DemoAnimation() {
  const frame = useRef(null);
  const [isReady, setIsReady] = useState(false);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const handleMessage = (event) => {
      if (event.origin !== DEMO_ORIGIN || event.source !== frame.current?.contentWindow) return;
      if (event.data === "lithium-demo-ready") setIsReady(true);
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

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
      src={`${DEMO_ORIGIN}/#/anotar/treino`}
      onLoad={() => frame.current?.contentWindow?.postMessage("lithium-demo-init", DEMO_ORIGIN)}
      title="Demo do Lithium"
      aria-hidden="true"
      tabIndex={-1}
      inert
      className={`pointer-events-none absolute top-0 left-0 origin-top-left border-0 ${isReady ? "" : "invisible"}`}
      style={{
        width: PHONE_WIDTH,
        height: `${100 / scale}%`,
        transform: `scale(${scale})`,
      }}
    />
  );
}

/**
 * O app por dentro: um celular em que o Treino A vai sendo registrado. A demo só carrega quando a seção aparece, e não
 * carrega para quem pede menos movimento ou pausa as animações.
 * @returns {JSX.Element} A seção do app, sem texto visível.
 */
export function AppShowcase() {
  const root = useRef(null);
  const { isSeen, isInView } = useStoppable(root);
  const isPausedNow = useSyncExternalStore(subscribeToPause, isPaused, serverSnapshot);
  const isReduced = useSyncExternalStore(
    subscribeToMotionPreference,
    isMotionReduced,
    serverSnapshot,
  );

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
            {isSeen && poster}
            <noscript>{poster}</noscript>
            {isSeen && !isPausedNow && !isReduced && <DemoAnimation />}
          </div>
        </div>
      </div>
    </section>
  );
}
