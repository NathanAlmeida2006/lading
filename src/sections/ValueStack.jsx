import { useRef } from "react";
import { CtaButton } from "../components/ui/CtaButton.jsx";
import { reveal, revealInCascade, useMotion, watchOffscreen } from "../sensory/index.js";
import { isMotionReduced } from "../sensory/tokens.js";
import { READY_VALUE_STACK } from "../content/valueStack.js";
import { CONTENT } from "../content/content.js";
import { BLOCK, ENVELOPE, SECTION_GAP } from "../app/ui.js";

// Traços 24x24 (estilo Lucide) por id de item; id sem ícone fica sem marca.
const ICONS = {
  "protocolo-hipertrofia": [
    "m6.5 6.5 11 11",
    "m21 21-1-1",
    "m3 3 1 1",
    "m18 22 4-4",
    "m2 6 4-4",
    "m3 10 7-7",
    "m14 21 7-7",
  ],
  "protocolo-dieta": [
    "M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2",
    "M7 2v20",
    "M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7",
  ],
  "protocolo-sono": ["M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"],
  app: ["M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z", "M12 18h.01"],
  "checklist-integrado": ["m3 17 2 2 4-4", "m3 7 2 2 4-4", "M13 6h8", "M13 12h8", "M13 18h8"],
  "plano-retorno": ["M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", "M3 3v5h5"],
};

/**
 * A oferta: o que o protocolo entrega, o preço e a garantia. Única ocorrência do preço na página (a âncora `#oferta`).
 * Sem preço "de", sem preço avulso por item e sem relógio de urgência: só o que a compra inclui, a condição de
 * lançamento e o valor real do checkout.
 *
 * Os dados vêm de `CONFIG.valueStack` já conferidos por `buildPresentableValueStack`. Sem bloco
 * válido, a seção não existe na página (devolve `null`).
 *
 * @param {object} props - Sem props.
 * @returns {JSX.Element|null} A seção, ou null sem bloco válido.
 */
export function ValueStack() {
  const root = useRef(null);

  useMotion(() => {
    if (isMotionReduced()) return;
    const node = root.current;
    if (!node) return;
    reveal(node.querySelector(".pilha__lista"));
    revealInCascade(node.querySelectorAll(".pilha__itens > li"), { interval: 50 });
    // O conector já entra com o cartão. Uma segunda revelação mudaria o ritmo do brilho.
    reveal(node.querySelector(".chamada"));
    return watchOffscreen(node, "-1px 0px");
  }, []);

  if (!READY_VALUE_STACK) return null;

  return (
    <section
      id="oferta"
      aria-labelledby="oferta-titulo"
      className={`${BLOCK} isolate border-t-0!`}
      ref={root}
    >
      <div className={`${ENVELOPE} relative z-1`}>
        <div className={`mx-auto flex min-w-0 max-w-[65ch] flex-col ${SECTION_GAP}`}>
          <ValueStackCard stackData={READY_VALUE_STACK} />

          <div className={`chamada flex flex-col items-center ${SECTION_GAP}`} data-revelar>
            <CtaButton position="oferta" label={CONTENT.offer.cta} />
            <Guarantee />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Cartão da pilha (lista, conector e preço), em tema escuro.
 *
 * @param {object} props
 * @param {object} props.stackData Saida de `buildPresentableValueStack`.
 * @returns {JSX.Element} O cartão da pilha.
 */
function ValueStackCard({ stackData }) {
  const { items, itemsTitle, currency, connector, offer } = stackData;
  return (
    <article
      className="pilha__lista relative rounded-dialog border border-line bg-surface-1 p-4 md:p-6 lg:p-8"
      data-revelar
    >
      <h2
        id="oferta-titulo"
        className="pb-3 text-center border-b-2 border-accent text-bone font-secondary text-h2 [--text-h2:31.2px] uppercase"
      >
        {itemsTitle}
      </h2>
      <ol className="pilha__itens" role="list">
        {items.map((item) => (
          <li
            className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-3 text-silver not-first:border-t not-first:border-line"
            key={item.id}
            data-revelar
          >
            <svg
              className="size-5 text-accent"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {(ICONS[item.id] ?? []).map((d) => (
                <path d={d} key={d} />
              ))}
            </svg>
            {/* Uma linha só: o nome mais longo mede ~16,1 vezes o corpo (medido); a largura útil é a tela menos o respiro do cartão e o ícone (98px). */}
            <p className="text-bone font-tertiary text-body [--text-body:min(14.4px,calc((100vw-98px)/16.5))] lg:[--text-body:16.2px] whitespace-nowrap leading-snug">
              {item.name}
            </p>
          </li>
        ))}
      </ol>

      {/* Quase a largura do cartão: a palavra mede ~3,2x o corpo (medido); largura útil = tela menos 66px. */}
      <p
        className="pilha__conector mx-auto py-6 md:py-8 text-center font-secondary font-extrabold uppercase leading-none shine-swept text-[length:min(144px,calc((100vw-66px)/3.4))]"
        data-revelar
      >
        {connector.label}
      </p>

      <div className="pilha__oferta @container flex flex-col gap-4 pt-4 border-t border-line">
        <dl>
          <dt className="text-silver font-secondary text-overline uppercase text-balance">
            {offer.label}
          </dt>
          <dd className="mt-2 flex flex-col items-center gap-2">
            {/* O preço mede cerca de 3,19em na Big Shoulders; a margem até 3,3em acomoda a sombra animada. */}
            <span
              data-price=""
              className="aberration whitespace-nowrap font-secondary text-[length:calc(100cqi/3.3)] leading-none font-extrabold tabular-nums"
            >
              {currency} {offer.price}
            </span>
            <span className="self-end font-tertiary text-body font-semibold text-bone">
              à vista
            </span>
          </dd>
          <dd className="mt-4 font-tertiary text-caption text-silver">
            Ou {offer.installments}x de {currency} {offer.installmentValue} no cartão
            <span className="mt-1 block">
              Total no cartão: {currency} {offer.totalInstallments}
            </span>
          </dd>
        </dl>
        <p className="flex items-center gap-3 text-bone font-secondary font-extrabold uppercase tracking-wide text-[length:clamp(18px,5.5vw,26px)] before:h-px before:flex-1 before:bg-accent after:h-px after:flex-1 after:bg-accent">
          {offer.seal}
        </p>
        <p className="font-tertiary text-[12.8px] lg:text-[14.4px] text-center text-silver leading-loose text-balance wrap-anywhere">
          {offer.subtext}
        </p>
      </div>
    </article>
  );
}

// O desenho de cada selo, pela chave `icon` de `CONTENT.offer.guarantee.seals`.
const SEAL_ICONS = {
  payment: (
    <>
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <path d="M2 10h20" />
    </>
  ),
  protection: (
    <>
      <rect width="18" height="11" x="3" y="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </>
  ),
  guarantee: (
    <>
      <path d="M8 2v4M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18M9 16l2 2 4-4" />
    </>
  ),
};

/**
 * Reversão de risco, logo abaixo do botão: a garantia em destaque, com o texto vindo de `CONTENT.offer.guarantee`.
 * @returns {JSX.Element} O bloco da garantia.
 */
function Guarantee() {
  const { title, text, seals } = CONTENT.offer.guarantee;
  return (
    <section
      aria-labelledby="garantia-titulo"
      className="pilha__garantia w-full overflow-clip rounded-card border border-line border-t-2 border-t-accent bg-surface-1"
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-4 px-4 py-5 sm:gap-x-4 sm:p-6">
        <div
          className="grid size-11 place-items-center rounded-control border border-accent/30 bg-accent/10 text-accent sm:size-12"
          aria-hidden="true"
        >
          <svg
            className="size-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </div>
        <h3
          id="garantia-titulo"
          className="font-secondary text-h2 text-pretty text-bone uppercase sm:text-h2-large"
        >
          {title}
        </h3>
        <p className="col-span-full font-tertiary text-body text-pretty text-silver sm:col-[2/-1]">
          {text}
        </p>
      </div>
      <ul
        className="grid divide-y divide-line border-t border-line bg-void/45 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        role="list"
      >
        {seals.map(({ icon, text: seal }) => (
          <li
            key={icon}
            className="flex min-w-0 items-center gap-3 px-4 py-3 font-tertiary text-caption font-medium text-bone"
          >
            <svg
              className="size-5 shrink-0 text-silver"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {SEAL_ICONS[icon]}
            </svg>
            {seal}
          </li>
        ))}
      </ul>
    </section>
  );
}
