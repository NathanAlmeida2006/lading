import { useRef } from "react";
import { CONTENT } from "../content/content.js";
import { DEMO_ORIGIN } from "../infra/config.js";
import { useCampaignParams } from "../infra/instrumentation.js";
import { CtaButton } from "../components/ui/CtaButton.jsx";
import { revealLineMask, reveal, useMotion } from "../sensory/index.js";
import { BLOCK, ENVELOPE, HEADING_GAP, MASK, SECTION_GAP } from "../app/ui.js";

const { title, text, cta } = CONTENT.demoInvite;

/**
 * O convite logo depois da animação: quem viu o treino sendo registrado vai testar a demo.
 * @returns {JSX.Element} A seção curta, com título, texto e o botão da demo.
 */
export function DemoInvite() {
  const root = useRef(null);
  // A compra também abre de dentro da demo: ela recebe a campanha para o checkout não perder a origem.
  const campaign = new URLSearchParams(useCampaignParams()).toString();

  useMotion(() => {
    const node = root.current;
    if (!node) return;
    revealLineMask(node.querySelector("h2"), { delay: 60 });
    reveal(node.querySelector("p"), { delay: 200 });
  }, []);

  return (
    <section id="demo" className={BLOCK} ref={root}>
      <div className={`${ENVELOPE} flex flex-col items-center text-center ${SECTION_GAP}`}>
        <header className={`flex flex-col items-center ${HEADING_GAP}`}>
          <h2
            className={`font-secondary text-display uppercase text-balance text-bone ${MASK}`}
            data-revelar
          >
            {title}
          </h2>
          <p
            className="max-w-[44ch] font-tertiary text-body text-pretty text-silver lg:text-body-lg"
            data-revelar
          >
            {text}
          </p>
        </header>
        <CtaButton label={cta} href={`${DEMO_ORIGIN}/${campaign && `?${campaign}`}`} />
      </div>
    </section>
  );
}
