import { CONFIG } from "./config.js";

/* -------------------------------------------------------------------------
   Alcance das seções
   ------------------------------------------------------------------------- */

/**
 * @typedef ReachDeps Dependências da mensuração.
 * @property {(subscriber: () => void) => () => void} subscribeToConsent - Assina as mudanças do consentimento.
 * @property {import("./contracts.js").PixelPort} pixel - A porta do pixel.
 * @property {import("./contracts.js").ClarityPort} clarity - A porta do Clarity.
 */

/**
 * @typedef ReachPort A porta do alcance.
 * @property {(reachById?: import("./contracts.js").ReachById) => () => void} startMeasurement - Liga a mensuração e devolve o desligamento.
 */

/**
 * Fábrica da mensuração de alcance das seções: manda um evento por seção, uma vez por carga de página.
 * @param {ReachDeps} deps - Dependências da mensuração.
 * @returns {ReachPort} A porta do alcance.
 */
export function createReach({ subscribeToConsent, pixel, clarity }) {
  const { sendEvent } = pixel;
  const sentSections = new Set(); // impressões de seção já enviadas ao Pixel nesta carga de página
  const seen = new Set();

  /** @param {string} id - Identificador de seção validado no mapa de alcance. */
  function reportSection(id) {
    if (seen.has(id) || !clarity.isEligible()) return;
    seen.add(id);
    clarity.sendEvent(`viu_${id.replaceAll("-", "_")}`);
  }

  /**
   * Liga a medição da página e devolve o desligamento. `reachById` é o mapa de sections.js
   * (id -> { etapa, canonico }); RF-L31 lê as canônicas, e a oferta vira `ViewContent`:
   * alcançá-la é o único ponto da página que significa interesse pelo produto.
   *
   * O observador existe com ou sem aceite: o Clarity mede sem cookies desde o início. O Pixel só envia com
   * aceite; no aceite o observador é recriado, e a primeira entrega do IntersectionObserver é o estado DAQUELE instante:
   * só conta para o Pixel o que está na tela. O que já passou não é retransmitido, e volta a contar se for revisitado.
   * A impressão só entra em `sentSections` depois de o evento ter saído de fato.
   * @param {import("./contracts.js").ReachById} [reachById={}] - Mapa de alcance das seções (`REACH_BY_ID`).
   * @returns {() => void} Desliga a mensuração: cancela a assinatura do consentimento e desconecta o observador.
   */
  function startMeasurement(reachById = {}) {
    /** @type {IntersectionObserver|undefined} */
    let observer;

    function synchronize() {
      observer?.disconnect();
      observer = undefined;
      // Os scripts já foram sincronizados pelo orquestrador (instrumentation.js), que assina o consentimento antes do alcance.
      if (document.hidden) return;
      observer = new IntersectionObserver(
        (entries) => {
          for (const { isIntersecting, target } of entries) {
            const id = target.id;
            if (
              !isIntersecting ||
              (!Object.prototype.hasOwnProperty.call(reachById, id) && id !== "espelho")
            )
              continue;
            reportSection(id);
            if (sentSections.has(id) || !reachById[id]) continue;
            const { etapa: stage, canonico: isCanonical } = reachById[id];
            const base = { secao: id, etapa: stage };
            const isSent =
              id === "oferta"
                ? sendEvent("ViewContent", { ...base, campanha: CONFIG.campaign })
                : sendEvent("SecaoAlcancada", {
                    ...base,
                    canonico: isCanonical,
                    campanha: CONFIG.campaign,
                  });
            if (!isSent) continue;
            sentSections.add(id);
            observer?.unobserve(target);
          }
        },
        // 40% DA JANELA, e não 40% da seção: a oferta (a pilha de valor, que vira ViewContent) é mais alta que a tela, nunca mostra 40% de si
        // de uma vez, e o evento dela não disparava. A seção conta como alcançada quando o topo dela
        // cruza a marca de 60% da altura da tela, que é o que 40% significava numa seção de uma tela.
        // O 1px tirado do alto descarta o toque de borda: com a seção seguinte exatamente no topo da tela,
        // a anterior encosta em y=0 sem mostrar nada, e o observador a daria como presente no aceite tardio.
        { rootMargin: "-1px 0px -40% 0px", threshold: 0 },
      );
      if (clarity.isEligible()) {
        const mirror = document.getElementById("espelho");
        if (mirror) observer.observe(mirror);
      }
      for (const id of Object.keys(reachById)) {
        const target = sentSections.has(id) ? null : document.getElementById(id);
        if (target) observer.observe(target);
      }
    }

    // O alcance da seção não comprova que o valor foi visto. O bloco e o próprio
    // valor precisam estar visíveis na aba ativa.
    const offer = document.querySelector(".pilha__oferta");
    const amount = offer?.querySelector("[data-price]");
    let isOfferVisible = false;
    let isAmountVisible = false;
    const price = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === offer) isOfferVisible = entry.isIntersecting;
          if (entry.target === amount) isAmountVisible = entry.intersectionRatio >= 0.5;
        }
        if (
          !document.hidden &&
          isOfferVisible &&
          isAmountVisible &&
          !seen.has("price") &&
          clarity.isEligible()
        ) {
          seen.add("price");
          clarity.sendEvent("viu_preco");
          price.disconnect();
        }
      },
      { threshold: [0, 0.5] },
    );

    function refresh() {
      price.disconnect();
      isAmountVisible = false;
      isOfferVisible = false;
      if (!document.hidden && offer && amount && !seen.has("price")) {
        price.observe(offer);
        price.observe(amount);
      }
      synchronize();
    }
    const cancel = subscribeToConsent(refresh);
    document.addEventListener("visibilitychange", refresh);
    refresh();
    return () => {
      cancel();
      document.removeEventListener("visibilitychange", refresh);
      price.disconnect();
      observer?.disconnect();
      observer = undefined;
    };
  }

  return { startMeasurement };
}
