import { useLayoutEffect, useRef } from "react";
import { isMotionReduced } from "../../sensory/tokens.js";
import { getTopWithin } from "../../sensory/ruler.js";

/**
 * Rola a tela do app do topo até `to`, em duração fixa.
 * @param {{current: HTMLElement|null}} scroller - Ref da área rolável.
 * @param {object} options - Trecho `to`, duração e `startAt`.
 * @returns {void}
 */
function useScrolling(scroller, { to, duration, startAt }) {
  useLayoutEffect(() => {
    const node = scroller.current;
    node.scrollTop = 0;
    if (isMotionReduced()) return undefined;

    const max = node.scrollHeight - node.clientHeight;
    const end = Math.min(max, getTopWithin(node.querySelector(to.target), node) - to.y);
    const pace = Math.max(0, end) / (duration / 1000);
    let frame = 0;
    let alive = true;
    let t0 = startAt ?? null;
    let y = 0;
    const walk = (now) => {
      y = Math.min(end, (Math.max(0, now - t0) / 1000) * pace);
      node.scrollTop = y;
    };
    // Com `startAt`, o primeiro quadro já sai no lugar em que a tela devia estar nesta hora.
    if (t0 != null) walk(performance.now());
    const step = (now) => {
      if (!alive) return;
      t0 ??= now;
      walk(now);
      if (y < end) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- intencional: to, duration e startAt são lidos uma vez na montagem; rodar de novo reiniciaria a rolagem; rolo é ref estável
}

/**
 * Uma tela do app Lithium, rolada por um usuário: a moldura de celular (430 px no desktop, a tela toda no celular)
 * e a rolagem rápida e de velocidade constante, que já começa andando (sem espera). `scope` é a classe que identifica a tela.
 *
 * A tela rola só um trecho, definido pelo que aparece nela: `to` { target, y } rola do topo até o `target` (seletor) chegar
 * a `y` px do topo da tela, em exatamente `duration` ms.
 * Quem tira a tela de cena é o vídeo (Video.jsx), na hora da batida. Sob movimento reduzido não rola: fica no topo.
 *
 * `startAt` (ms, no relógio de `performance.now()`): a hora em que o estágio devia entrar. A rolagem com `to` conta dele, e não do primeiro
 * quadro depois de montar: se o React monta tarde (celular, CPU carregada), a tela chega ao alvo na hora do corte seguinte, e
 * não depois dele. Sem `startAt`, conta do primeiro quadro.
 *
 * Um dedo (toque translúcido) arrasta para cima sobre a tela, em loop, enquanto ela rola.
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
  const scroller = useRef(null);
  useScrolling(scroller, { to, duration, startAt });

  return (
    <div
      className={`${scope} absolute inset-0 z-4 flex justify-center bg-void`}
      aria-hidden="true"
      inert
    >
      <div className="app-moldura relative h-full w-full max-w-107.5 overflow-hidden border-x border-line [contain:paint]">
        <div
          className="app-scroller relative h-full overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          ref={scroller}
        >
          {children}
        </div>
        {/* O dedo: um toque que arrasta para cima, de novo e de novo, como quem rola (só com movimento). */}
        <span
          className="hidden motion-safe:block absolute z-10 left-[68%] bottom-[16%] size-14 rounded-full bg-white/20 ring-2 ring-white/50 pointer-events-none opacity-0 animate-finger"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
