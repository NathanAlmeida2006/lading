import { useLayoutEffect, useRef } from "react";
import { isMotionReduced } from "../../sensory/tokens.js";
import { getTopWithin } from "../../sensory/ruler.js";

/**
 * Anima a tela pela composição do navegador, com o início no relógio do corte.
 * @param {{current: HTMLElement|null}} content - Ref do conteúdo que sobe.
 * @param {object} options - Trecho `to`, duração e `startAt`.
 * @returns {void}
 */
function useScrolling(content, { to, duration, startAt }) {
  const { target, y } = to;
  useLayoutEffect(() => {
    const node = content.current;
    const viewport = node?.parentElement;
    const marker = node?.querySelector(target);
    if (!viewport || !marker || !node.animate || isMotionReduced()) return;

    const max = node.offsetHeight - viewport.clientHeight;
    const end = Math.max(0, Math.min(max, getTopWithin(marker, node) - y));
    if (end === 0) return;

    const animation = node.animate(
      [{ transform: "translateY(0px)" }, { transform: `translateY(-${end}px)` }],
      { duration, easing: "cubic-bezier(0.3, 0, 0.35, 1)", fill: "both" },
    );
    if (startAt != null) animation.currentTime = Math.max(0, performance.now() - startAt);
    return () => animation.cancel();
  }, [content, duration, startAt, target, y]);
}

/**
 * Uma tela do app Lithium, rolada dentro da moldura de celular. `scope` é a classe que identifica a tela.
 *
 * A tela rola só um trecho, definido pelo que aparece nela: `to` { target, y } rola do topo até o `target` (seletor) chegar
 * a `y` px do topo da tela, em exatamente `duration` ms.
 * O agendador troca a tela na batida. Sob movimento reduzido, o conteúdo fica no topo.
 *
 * `startAt` alinha a rolagem ao corte. Sem esse valor, a rolagem conta a partir da montagem.
 *
 * @param {object} props
 * @param {string} props.scope - Classe que identifica a tela.
 * @param {ReactNode} props.children - Conteúdo da tela.
 * @param {{target: string, y: number}} props.to - Trecho da rolagem: do topo até `target` chegar a `y` px.
 * @param {number} [props.duration=1200] - Tempo da rolagem, em ms.
 * @param {number} [props.startAt] - Hora em que o estágio devia entrar.
 * @returns {JSX.Element} A moldura de celular, com a tela rolando.
 */
export function AppScreen({ scope, children, to, duration = 1200, startAt }) {
  const content = useRef(null);
  useScrolling(content, { to, duration, startAt });

  return (
    <div
      className={`${scope} absolute inset-0 z-4 flex justify-center bg-void`}
      aria-hidden="true"
      inert
    >
      <div className="app-moldura relative h-full w-full max-w-107.5 overflow-hidden border-x border-line [contain:paint]">
        <div className="app-scroller relative" ref={content}>
          {children}
        </div>
      </div>
    </div>
  );
}
