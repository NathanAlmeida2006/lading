import { useEffect, useRef, useSyncExternalStore } from "react";
import { CONTENT } from "../content/content.js";
import { useStoppable } from "../components/ui/useStoppable.js";
import { Rails } from "../components/visuals/Rails.jsx";
import { DemoPreview } from "../components/visuals/DemoPreview.jsx";
import { isPaused, subscribeToPause } from "../sensory/pause.js";
import { isMotionReduced, subscribeToMotionPreference } from "../sensory/tokens.js";
import { BLOCK, ENVELOPE } from "../app/ui.js";

const serverSnapshot = () => false;

/**
 * O app por dentro: a ficha fica visível mesmo com a reprodução pausada.
 * @returns {JSX.Element} A seção do app, sem texto visível.
 */
export function AppShowcase() {
  const root = useRef(null);
  const phone = useRef(/** @type {HTMLDivElement|null} */ (null));
  const tiltLayer = useRef(/** @type {HTMLDivElement|null} */ (null));
  const { isInView } = useStoppable(root);
  const isPausedNow = useSyncExternalStore(subscribeToPause, isPaused, serverSnapshot);
  const isReduced = useSyncExternalStore(
    subscribeToMotionPreference,
    isMotionReduced,
    serverSnapshot,
  );
  const canPlay = !isPausedNow && !isReduced;

  useEffect(() => {
    const device = phone.current;
    const layer = tiltLayer.current;
    if (!canPlay || !device || !layer) return;

    let frame = 0;
    const updateTilt = () => {
      frame = 0;
      // Medir a caixa fixa evita que a própria inclinação altere a referência da rolagem.
      const { top, height } = device.getBoundingClientRect();
      const offset = (top + height / 2) / window.innerHeight - 0.5;
      // A tela fica frontal na faixa central, onde o visitante acompanha o treino.
      const progress = Math.min(1, Math.max(0, (Math.abs(offset) - 0.1) / 0.4));
      const angle = Math.sign(offset) * 10 * progress ** 2 * (3 - 2 * progress);
      layer.style.transform = angle ? `perspective(1400px) rotateX(${angle}deg)` : "";
    };
    const scheduleTilt = () => {
      if (!frame) frame = requestAnimationFrame(updateTilt);
    };
    const stopTrackingScroll = () => {
      window.removeEventListener("scroll", scheduleTilt);
      cancelAnimationFrame(frame);
      frame = 0;
    };

    // A margem antecipa a pose antes de o aparelho aparecer. Ao sair dela, conservamos
    // a última pose e paramos de medir, sem voltar bruscamente à posição frontal.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          window.addEventListener("scroll", scheduleTilt, { passive: true });
          scheduleTilt();
        } else {
          stopTrackingScroll();
        }
      },
      { rootMargin: "160px 0px" },
    );
    observer.observe(device);
    window.addEventListener("resize", scheduleTilt);
    window.addEventListener("pageshow", scheduleTilt);
    updateTilt();
    return () => {
      observer.disconnect();
      stopTrackingScroll();
      window.removeEventListener("resize", scheduleTilt);
      window.removeEventListener("pageshow", scheduleTilt);
      layer.style.removeProperty("transform");
    };
  }, [canPlay]);

  return (
    <section ref={root} id="app" className={`${BLOCK} isolate`} aria-labelledby="demo-title">
      <Rails isRunning={isInView} />
      <div className={`${ENVELOPE} relative z-1`}>
        <h2 id="demo-title" className="sr-only">
          {CONTENT.demo.title}
        </h2>
        {/* Os trilhos das pontas correm nas bordas da coluna: no celular, o aparelho fica 24px para dentro deles. */}
        <div
          ref={phone}
          role="img"
          aria-label={CONTENT.demo.animation}
          className="relative mx-auto aspect-[390/820] w-[calc(100%-var(--space-7))] max-w-102 supports-[width:1svh]:max-w-[min(calc(var(--spacing)*102),37svh)] lg:supports-[width:1svh]:max-w-[min(calc(var(--spacing)*102),43svh)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 -bottom-2 h-8 rounded-full bg-black/65 blur-lg"
          />
          <div ref={tiltLayer} className="absolute inset-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[12%/5.7%] border border-silver/25 bg-linear-to-br from-line-strong via-surface-2 to-line-strong"
            >
              <span className="absolute top-[14%] -left-0.5 h-[3%] w-0.5 rounded-l-sm bg-line-strong" />
              <span className="absolute top-[20%] -left-0.5 h-[5.5%] w-0.5 rounded-l-sm bg-line-strong" />
              <span className="absolute top-[27%] -left-0.5 h-[5.5%] w-0.5 rounded-l-sm bg-line-strong" />
              <span className="absolute top-[23%] -right-0.5 h-[8%] w-0.5 rounded-r-sm bg-line-strong" />
              <div className="absolute inset-px rounded-[11.8%/5.6%] border border-silver/20 bg-black" />
            </div>
            {/* O recorte e o indicador usam o mesmo fundo da ficha para dar continuidade ao vidro. */}
            <div className="absolute inset-x-[2.25%] inset-y-[1.07%] grid grid-rows-[6%_minmax(0,1fr)_2.8%] overflow-hidden rounded-[10.4%/4.9%] bg-void">
              <div aria-hidden="true" className="grid place-items-center">
                <span className="relative h-[56%] w-[28%] rounded-full border border-line/60 bg-black">
                  <span className="absolute top-1/2 right-[12%] aspect-square h-1/3 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_35%,var(--silver),var(--surface-2)_42%,var(--void)_75%)]" />
                </span>
              </div>
              <div className="relative min-w-0 overflow-hidden">
                <DemoPreview
                  key={canPlay ? "playing" : "still"}
                  scene="workout"
                  canPlay={canPlay}
                />
              </div>
              <div aria-hidden="true" className="grid place-items-center">
                <span className="h-[15%] w-[31%] rounded-full bg-bone/65" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
