import { Component, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CONFIG } from "../../infra/config.js";
import { answerConsent, useConsent } from "../../infra/instrumentation.js";
import { getDocumentUrl } from "../../infra/validation.js";

/**
 * Consentimento antes do evento de terceiro (RNF-L23).
 *
 * O Clarity mede o funil sem cookies até o aceite. O pixel da Meta (marketing) continua esperando o aceite (o orquestrador está em instrumentation.js, não aqui).
 *
 * Barra fixa na base, NÃO modal (decisão do dono em 16/12/2026, depois do primeiro dia de anúncio): o modal de 25/11/2026
 * apagava a dobra e travava a rolagem e o CTA até a resposta. Com a barra aberta a página segue rolando e o CTA segue
 * clicável; ela não rouba o foco (fica logo depois do "pular" na ordem do DOM) e não reabre sozinha. "Recusar" é um botão
 * do mesmo tamanho e do mesmo contorno que "Aceitar": o consentimento continua tudo ou nada. A doca de venda fica oculta
 * enquanto não há resposta (Dock.jsx), então as duas barras nunca disputam a base.
 *
 * Renderiza `null` no primeiro passe para não divergir do HTML pré-renderizado
 * (o servidor não sabe o que este visitante já respondeu).
 */
const SHOW_DELAY_MS = 1500;

const BAR =
  "fixed inset-x-0 bottom-0 z-20 flex flex-wrap items-center gap-x-3 gap-y-2 " +
  "pl-[max(--spacing(4),env(safe-area-inset-left))] pr-[max(--spacing(4),env(safe-area-inset-right))] " +
  "pt-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))] rounded-t-dialog bg-surface-1 text-bone border-t border-line-strong " +
  "animate-rise motion-reduce:animate-none";

const BUTTON =
  "inline-flex items-center justify-center min-h-11 px-3 rounded-control border border-line-strong cursor-pointer " +
  "bg-transparent font-tertiary text-sm font-semibold text-bone";

const PRIVACY_URL = getDocumentUrl(CONFIG.legal.privacyPolicy);

/**
 * @returns {JSX.Element|null} Nada depois de respondido; a barra enquanto a resposta não existe.
 */
function ConsentBar() {
  // A resposta mora em instrumentation.js, que também decide o pixel: aqui só se pergunta e se lê.
  const answer = useConsent();
  const isDecided = answer !== null;

  // A barra espera 1,5 s para não brigar com a entrada da primeira dobra.
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsReady(true), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const bar = useRef(null);
  const isVisible = isReady && !isDecided;
  useLayoutEffect(() => {
    const node = bar.current;
    if (!node) return;
    const root = document.documentElement;
    const update = () =>
      root.style.setProperty(
        "--consent-height",
        `${Math.ceil(node.getBoundingClientRect().height)}px`,
      );
    update();
    root.classList.add("consent-open");
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => {
      observer.disconnect();
      root.classList.remove("consent-open");
      root.style.removeProperty("--consent-height");
    };
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <aside ref={bar} className={BAR} aria-label="Aviso de cookies">
      <p className="w-full xs:w-auto xs:flex-1 min-w-0 font-tertiary text-caption [--text-caption:11.05px] text-silver text-center">
        Aceitar uso de cookies para navegação?{" "}
        {PRIVACY_URL && (
          <a className="underline underline-offset-4 text-bone" href={PRIVACY_URL}>
            Política de privacidade
          </a>
        )}
      </p>
      <div className="grid grid-cols-2 w-full gap-2 xs:flex xs:w-auto xs:flex-none">
        <button type="button" className={BUTTON} onClick={() => answerConsent(false)}>
          Recusar
        </button>
        <button type="button" className={BUTTON} onClick={() => answerConsent(true)}>
          Aceitar
        </button>
      </div>
    </aside>
  );
}

/**
 * Isola o aviso: um erro dele (render ou efeito) some com a barra e nunca desmonta a página. Falha fechada: sem barra não
 * há aceite, e o pixel da Meta, que espera o aceite, segue desligado. O React já registra o erro no console.
 * @extends {Component<{children: import("react").ReactNode}, {hasFailed: boolean}>}
 */
class ConsentBoundary extends Component {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  render() {
    return this.state.hasFailed ? null : this.props.children;
  }
}

/**
 * @returns {JSX.Element} A barra de consentimento, dentro da sua barreira de erro.
 */
export function ConsentBanner() {
  return (
    <ConsentBoundary>
      <ConsentBar />
    </ConsentBoundary>
  );
}
