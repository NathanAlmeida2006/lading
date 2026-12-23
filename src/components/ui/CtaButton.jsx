import { useRef } from "react";
import { pulse } from "../../sensory/index.js";
import { buildCheckoutUrl, useCampaignParams } from "../../infra/instrumentation.js";
import { CTA_SHORT_VERB } from "../../infra/config.js";

/**
 * O botão primário leva ao checkout da Hotmart por padrão (RF-L01).
 * Um destino explícito permite também navegar para uma seção da página.
 *
 * É um `<a>`, não um `<button>` com handler, de propósito: sem JS o link
 * continua clicável e a página continua vendendo (RNF-L16).
 *
 * `isGhost` é a variante em contorno, usada no rodapé: mesmo verbo, mesmo destino, sem a
 * inundação de acento.
 *
 * `shouldHideDock` marca o botão como alvo da doca: ela some enquanto ele tiver qualquer pixel na tela.
 *
 * O rótulo é o texto da seção onde o botão mora (`label`, de src/content/content.js); sem ele vale o padrão
 * `CTA_SHORT_VERB`. Ele é duplicado dentro de um recorte e desliza no eixo Y no hover: é o
 * text roll, que os cinco sites da engenharia reversa usam sem exceção. Não é
 * tique de template, e convenção do gênero. A cópia leva `aria-hidden`.
 */
const BASE =
  "button group/botao relative inline-flex max-w-full min-w-0 items-center justify-center gap-3 rounded-control border " +
  "cursor-pointer overflow-clip no-underline font-secondary text-label uppercase " +
  "focus-visible:outline-offset-(--space-1) " +
  "transition-[background,color] duration-(--motion-fast) ease-(--ease-default)";

const SOLID =
  "bg-accent border-accent text-bone " +
  "hover:bg-transparent hover:text-bone focus-visible:bg-transparent focus-visible:text-bone";

const GHOST =
  "bg-transparent border-bone text-bone " +
  "hover:bg-bone hover:text-void focus-visible:bg-bone focus-visible:text-void";

// 280px de largura mínima, mas nunca mais larga que a coluna em que o botão mora: a oferta e o rodapé
// ficam numa coluna de 208 a 232px entre 1024 e 1439px, e 280px de piso sangrava para fora dela.
const WIDE = "w-full xs:w-auto xs:min-w-[min(280px,100%)] min-h-14 px-6 py-4";
const FULL = "w-full xs:min-w-[min(280px,100%)] min-h-14 px-6 py-4";
// Em tela estreita a doca reserva uma linha inteira ao CTA. Em outras larguras,
// ela pode quebrar a linha sem reduzir o alvo ou cortar o rótulo ampliado.
const COMPACT = "w-full xs:w-auto shrink-0 min-h-12 px-4 py-3";

const LABEL =
  "block whitespace-normal py-1 transition-[translate] duration-(--motion-base) ease-(--ease-default) " +
  "motion-safe:group-hover/botao:-translate-y-full motion-safe:group-focus-visible/botao:-translate-y-full";

/**
 * @param {object} props
 * @param {import("../../infra/contracts.js").CtaPosition} [props.position] - Posição do botão de compra na página (dobra, espelho, doca...), enviada ao rastreador e a `data-posicao`; sem uso com `href`.
 * @param {boolean} [props.isCompact=false] - Versão compacta, para a doca.
 * @param {boolean} [props.isGhost=false] - Variante em contorno, usada no rodapé.
 * @param {boolean} [props.isFullWidth=false] - Ocupa a largura total do pai.
 * @param {boolean} [props.shouldHideDock=false] - Marca o botao como alvo da doca.
 * @param {string} [props.href] - Destino de um botão que não é de compra: âncora da página ou endereço da demo.
 * @param {string} [props.label] - Texto do botao; sem ele, `CTA_SHORT_VERB`.
 * @returns {JSX.Element}
 */
export function CtaButton({
  position,
  label = CTA_SHORT_VERB,
  href,
  isCompact = false,
  isGhost = false,
  isFullWidth = false,
  shouldHideDock = false,
}) {
  const buttonRef = useRef(null);
  const params = useCampaignParams();
  function handleClick() {
    pulse(buttonRef.current);
  }

  return (
    <a
      ref={buttonRef}
      className={`${BASE} ${isGhost ? GHOST : SOLID} ${isCompact ? COMPACT : isFullWidth ? FULL : WIDE}`}
      href={href ?? buildCheckoutUrl(params)}
      // Um destino fora da página (a demo) abre em outra aba: a landing continua aberta para a compra.
      target={href?.startsWith("http") ? "_blank" : undefined}
      rel="noopener"
      onClick={handleClick}
      onAuxClick={(event) => {
        if (event.button === 1) handleClick();
      }}
      data-posicao={href ? undefined : position}
      data-oculta-doca={shouldHideDock ? "" : undefined}
    >
      <span className="botao__rolo relative block min-w-0 overflow-clip">
        <span className={LABEL}>{label}</span>
        <span className={`${LABEL} absolute inset-x-0 top-full`} aria-hidden="true">
          {label}
        </span>
      </span>
      <span
        className="relative shrink-0 transition-[translate] duration-(--motion-fast) ease-(--ease-default) motion-safe:group-hover/botao:translate-x-1"
        aria-hidden="true"
      >
        <span className="group-aria-busy/botao:invisible">&#8594;</span>
        <span className="absolute inset-0 m-auto hidden size-[1em] rounded-full border border-current border-r-transparent group-aria-busy/botao:block motion-safe:animate-spin" />
      </span>
    </a>
  );
}
