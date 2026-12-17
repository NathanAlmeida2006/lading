/**
 * Contratos compartilhados da instrumentação: só tipos, nenhum código. Moram aqui, e não no pixel nem no alcance,
 * porque os módulos de `src/infra/` não se importam entre si (nem em `import("...")` de JSDoc).
 */

/**
 * @typedef {"PageView"|"ViewContent"|"InitiateCheckout"|"SecaoAlcancada"} PixelEventName
 * Os eventos que a página sabe enviar (RF-L28). `Purchase` não está aqui de propósito.
 */

/**
 * @typedef {"dobra"|"espelho"|"mapa"|"video"|"oferta"|"fechamento"|"rodape"|"doca"} CtaPosition
 * Posição do botão de compra na página: vai ao pixel como `posicaoCTA` e ao DOM como `data-posicao`.
 */

/**
 * @typedef CheckoutPayload Payload de `InitiateCheckout`.
 * @property {CtaPosition} posicaoCTA - Posição do CTA clicado.
 * @property {string} campanha - Identificador da campanha.
 */

/**
 * @typedef ViewContentPayload Payload de `ViewContent` (a oferta alcançada).
 * @property {string} secao - Id da seção.
 * @property {number} etapa - Etapa canônica da seção.
 * @property {string} campanha - Identificador da campanha.
 */

/**
 * @typedef SectionReachedPayload Payload de `SecaoAlcancada`.
 * @property {string} secao - Id da seção.
 * @property {number} etapa - Etapa canônica da seção.
 * @property {boolean} [canonico] - Seção do RF-L31; ausente nas suplementares.
 * @property {string} campanha - Identificador da campanha.
 */

/** @typedef {CheckoutPayload|ViewContentPayload|SectionReachedPayload} PixelPayload */

/**
 * @typedef PixelPort A porta do pixel.
 * @property {(isForSending?: boolean) => boolean} isEligible - Se o pixel pode carregar (`false`) ou enviar (`true`, padrão).
 * @property {() => void} loadPixel - Carrega o pixel, uma vez, ou revoga o aceite quando ele foi retirado.
 * @property {(name: PixelEventName, data?: PixelPayload) => boolean} sendEvent - Envia um evento permitido; `true` quando saiu.
 * @property {(ctaPosition: CtaPosition) => void} trackCheckoutStart - Registra a intenção de compra no clique de um CTA; a guarda do checkout confirmado é de instrumentation.js.
 */

/**
 * @typedef ClarityPort A porta do Clarity (replay e mapa de calor).
 * @property {(isForSending?: boolean) => boolean} isEligible - Se o Clarity pode carregar (`false`) ou enviar (`true`, padrão).
 * @property {() => void} loadClarity - Carrega o Clarity, uma vez, sem esperar o aviso (anônimo e sem cookies), e alinha os cookies de análise com a resposta.
 * @property {(key: string, value: string) => void} setTag - Grava uma tag na sessão.
 * @property {(name: string) => void} sendEvent - Envia um evento personalizado.
 */

/**
 * @typedef PostHogPort A porta do PostHog (eventos de produto e logs).
 * @property {() => void} loadPostHog - Carrega o SDK, uma vez, sem esperar o aviso (persistência em memória); o aceite passa para localStorage+cookie, e a recusa apaga o que ele gravou.
 * @property {(name: Parameters<import("posthog-js").PostHog["capture"]>[0], properties?: Parameters<import("posthog-js").PostHog["capture"]>[1], options?: Parameters<import("posthog-js").PostHog["capture"]>[2]) => void} capture - Envia um evento (anônimo, em memória, sem aceite); `options` vai ao SDK como está.
 * @property {(options: Parameters<import("posthog-js").PostHog["captureLog"]>[0]) => void} captureLog - Envia um log.
 */

/**
 * @typedef {Record<string, {etapa: number, canonico?: boolean}>} ReachById
 * Mapa de alcance das seções: id estável da seção para a etapa canônica e a marca do RF-L31 (`REACH_BY_ID`).
 */

export {};
