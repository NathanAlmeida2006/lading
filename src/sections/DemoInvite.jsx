import { useRef, useSyncExternalStore } from "react";
import { CONTENT } from "../content/content.js";
import { DEMO_ORIGIN } from "../infra/config.js";
import { useCampaignParams } from "../infra/instrumentation.js";
import { CtaButton } from "../components/ui/CtaButton.jsx";
import { useStoppable } from "../components/ui/useStoppable.js";
import { DemoPreview } from "../components/visuals/DemoPreview.jsx";
import { isPaused, subscribeToPause } from "../sensory/pause.js";
import { isMotionReduced, subscribeToMotionPreference } from "../sensory/tokens.js";
import { BLOCK, ENVELOPE, GRID_12, HEADING_GAP, SECTION_GAP } from "../app/ui.js";

const { title, text, cta } = CONTENT.demoInvite;
const serverSnapshot = () => false;

/**
 * O convite logo depois da animação: quem viu o treino sendo registrado vai testar a demo.
 * @returns {JSX.Element} O cartaz com a chamada da demo e a navegação pelas trilhas.
 */
export function DemoInvite() {
  const preview = useRef(/** @type {HTMLDivElement|null} */ (null));
  const { isSeen } = useStoppable(preview);
  const isPausedNow = useSyncExternalStore(subscribeToPause, isPaused, serverSnapshot);
  const isReduced = useSyncExternalStore(
    subscribeToMotionPreference,
    isMotionReduced,
    serverSnapshot,
  );
  const shouldPlay = isSeen && !isPausedNow && !isReduced;
  // A compra também abre de dentro da demo: ela recebe a campanha para o checkout não perder a origem.
  const campaign = new URLSearchParams(useCampaignParams()).toString();

  return (
    <section id="demo" className={`${BLOCK} isolate`} aria-labelledby="demo-invite-title">
      <div
        className={`${ENVELOPE} relative z-1 grid ${SECTION_GAP} ${GRID_12} py-3 md:py-6 lg:items-center lg:py-8`}
      >
        <header className={`flex min-w-0 flex-col items-start ${HEADING_GAP} lg:col-[1/span_5]`}>
          <h2
            id="demo-invite-title"
            className="font-secondary text-h1 text-balance uppercase [--text-h1:51.2px] lg:text-display lg:[--text-display:clamp(48px,6.2vw,89.6px)]"
          >
            {title.join(" ")}
          </h2>
          <p className="max-w-prose font-tertiary text-body text-pretty text-silver lg:text-body-lg">
            {text}
          </p>
          <CtaButton label={cta} href={`${DEMO_ORIGIN}/${campaign && `?${campaign}`}`} />
        </header>

        <div
          ref={preview}
          role="img"
          aria-label="Prévia dos mapas das trilhas de Hipertrofia, Dieta e Sono no app Lithium"
          className="relative aspect-4/3 min-h-56 min-w-0 overflow-clip bg-void sm:aspect-16/10 lg:col-[6/-1]"
        >
          <img
            src="/images/app-trilha.webp"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover object-[center_20%]"
          />
          {shouldPlay && <DemoPreview scene="tracks" canPlay />}
        </div>
      </div>
    </section>
  );
}
