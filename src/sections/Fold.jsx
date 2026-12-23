import { Thread } from "../components/ui/Thread.jsx";
import { CoverBackground } from "../components/visuals/CoverBackground.jsx";
import { Frame } from "../components/ui/Frame.jsx";
import { Wordmark } from "../components/ui/Wordmark.jsx";
import { CtaButton } from "../components/ui/CtaButton.jsx";
import { CONTENT } from "../content/content.js";
import {
  LAYER,
  HIGHLIGHT,
  ENVELOPE,
  GRAIN,
  LINE,
  RAW_NUMBERS,
  PANEL,
  OUTLINED,
} from "../app/ui.js";

const ENTER_CLASS = "animate-reveal motion-reduce:animate-none";

/**
 * A dobra deixa parte da próxima seção visível quando há espaço. A headline tem duas linhas
 * compostas à mão, encostando nas bordas do container, a segunda só em contorno de fio.
 * A linha “PERDIDO NA” mede cerca de 4,13em com o espaçamento. O tamanho segue a largura
 * da coluna, com folga para o contorno.
 *
 * O conteúdo pode ampliar a altura em telas baixas. A entrada é toda CSS, sem esperar o pacote de
 * JavaScript, para o LCP (RNF-L01) não depender da hidratação.
 * @param {object} props - Sem props.
 * @returns {JSX.Element} A seção da dobra.
 */
export function Fold() {
  return (
    // data-oculta-doca: a doca fica sempre visível, menos na dobra.
    <section
      className={`${PANEL} ${GRAIN} panel-cover pendente:[--base:300ms]`}
      id="inicio"
      data-oculta-doca=""
    >
      <CoverBackground />
      <Frame entrance="css" />

      <div className={`${ENVELOPE} relative flex-none`}>
        <Wordmark />
      </div>

      <div
        className={`${ENVELOPE} relative z-1 flex flex-1 flex-col items-start justify-center gap-4 tela-rasa:gap-2`}
      >
        <div className="@container flex w-full flex-col gap-4 tela-rasa:gap-3">
          <Thread delay={260} />
          <h1 className="painel__titulo flex flex-col gap-[0.05em] w-full whitespace-nowrap text-bone font-secondary text-display-xxl [--text-display-xxl:min(calc((100vw-32px)/4.5),150px)] md:[--text-display-xxl:145px] lg:[--text-display-xxl:min(calc((100vw-96px)/4.5),226px)] wide:[--text-display-xxl:290px] supports-[width:1cqi]:[--text-display-xxl:calc((100cqi-2px)/4.25)]! [font-size:min(var(--text-display-xxl),15svh)] uppercase tabular-nums">
            <span className={LINE}>
              <span
                className={`linha__texto block ${LAYER} animate-raise motion-reduce:animate-none`}
              >
                {CONTENT.fold.headline.lines[0]}
              </span>
            </span>{" "}
            <span className={LINE}>
              <span
                className={`linha__texto block ${LAYER} ${OUTLINED} animate-raise motion-reduce:animate-none [--delay:60ms]`}
              >
                {CONTENT.fold.headline.lines[1]}
              </span>
            </span>
          </h1>
          <Thread delay={320} />
        </div>

        <p
          className={`painel__corpo max-w-prose text-silver font-tertiary text-[length:1.125rem] leading-[1.55] tela-rasa:leading-[1.4] ${ENTER_CLASS}`}
        >
          {CONTENT.fold.subheadline.text}
        </p>

        {/* Âncora para a oferta: o Lenis (`anchors: true`) faz a rolagem suave, e sem JS o salto é nativo. */}
        <div className={`mt-8 tela-rasa:mt-2 w-full xs:w-auto ${ENTER_CLASS} [--delay:100ms]`}>
          <CtaButton href="#oferta" label={CONTENT.fold.cta} />
        </div>
      </div>

      <div
        className={`${ENVELOPE} painel__rodape relative z-1 flex shrink-0 items-end justify-between gap-4 text-silver tela-rasa:hidden ${ENTER_CLASS} [--delay:160ms]`}
      >
        {/* Um link de verdade, e não enfeite: a seta animada parece clicável, e o toque nela era clique morto no Clarity. */}
        <a
          href="#video"
          className="flex flex-col min-h-11 min-w-11 text-silver font-secondary text-overline uppercase"
          aria-label="Rolar pra ver o vídeo"
        >
          <span>rolar</span>
          <span>pra ver</span>
          <span
            className="block mt-1 text-silver font-tertiary text-[18px] leading-none animate-arrow motion-reduce:animate-none"
            aria-hidden="true"
          >
            &#8595;
          </span>
        </a>
        <ul className={RAW_NUMBERS} role="list">
          {CONTENT.fold.highlights.map(({ valor, label }) => (
            <li key={label}>
              <b className={HIGHLIGHT}>{valor}</b> {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
