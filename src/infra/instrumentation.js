// A landing registra intenção de compra. Só a Hotmart confirma a venda.
// Os adaptadores sobrevivem a remontagens e compartilham o estado com a entrada antecipada.
import { buildCheckoutUrl, createCampaignParams } from "./params.js";
import { CTA_POSITIONS } from "./contracts.js";
import { CONFIG, DEMO_ORIGIN } from "./config.js";
import { createConsent } from "./consent.js";
import { createPixel } from "./pixel.js";
import { createClarity } from "./clarity.js";
import { createReach } from "./reach.js";

export { buildCheckoutUrl };

// Primeiro de tudo: lê os parâmetros da visita uma vez e limpa a URL (params.js), antes de qualquer rastreador carregar.
const campaignParams = createCampaignParams();
const consent = createConsent();
const pixel = createPixel(consent.readConsent);
// `criativo` = utm_content do anuncio: filtra as gravações por criativo no painel do Clarity. A captura só guarda valor já
// validado (mesma regra do checkout), então a URL nunca escreve texto livre na tag.
// A visibilidade inicial distingue visitas que começam em uma aba oculta.
const clarity = createClarity(consent.readConsent, () => ({
  criativo: campaignParams.readCampaignParams().utm_content,
  vis: document.visibilityState,
}));
const reach = createReach({
  subscribeToConsent: consent.subscribeToConsent,
  pixel,
  clarity,
});

/** Mede a primeira dobra assim que o HTML está disponível, sem esperar o React. */
export function observeFold() {
  const fold = document.getElementById("inicio");
  if (!fold || !clarity.isEligible()) return;
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting || document.hidden) return;
      clarity.sendEvent("viu_dobra");
      observer.disconnect();
      document.removeEventListener("visibilitychange", observe);
    },
    { rootMargin: "-1px" },
  );
  function observe() {
    observer.disconnect();
    if (!document.hidden && fold) observer.observe(fold);
  }
  document.addEventListener("visibilitychange", observe);
  observe();
}

export function loadTrackers() {
  clarity.loadClarity();
  pixel.loadPixel();
}

/**
 * Hook: os parâmetros da visita (ver `createCampaignParams`).
 * @returns {import("./params.js").CampaignParams} Os parâmetros da visita.
 */
export const useCampaignParams = campaignParams.useCampaignParams;

/**
 * Lê a resposta do consentimento (ver `createConsent`).
 * @returns {boolean|null} `true`, `false`, ou `null` sem resposta.
 */
export const readConsent = consent.readConsent;

/**
 * Assina as mudanças do consentimento (ver `createConsent`).
 * @param {() => void} subscriber - Chamado a cada resposta do visitante.
 * @returns {() => void} Cancela a assinatura.
 */
export const subscribeToConsent = consent.subscribeToConsent;

/**
 * Hook: a resposta do consentimento (ver `createConsent`).
 * @returns {boolean|null} A resposta atual do visitante.
 */
export const useConsent = consent.useConsent;

/**
 * Grava a resposta do consentimento (ver `createConsent`).
 * @param {unknown} accepted - `true` quando o visitante aceitou; `null` para reabrir a escolha; qualquer outro valor é recusa.
 * @returns {void}
 */
export const answerConsent = consent.answerConsent;

/**
 * @param {import("./contracts.js").CtaPosition} ctaPosition - Posição do botão.
 */
export function trackCheckoutStart(ctaPosition) {
  if (CONFIG.checkout.confirmedUrl !== true) return;
  clarity.setTag("posicao_cta", ctaPosition);
  clarity.sendEvent("clicou_checkout");
  pixel.trackCheckoutStart(ctaPosition);
}

function isTrackerPending() {
  const trackers = /** @type {Window & {clarity?: {v?: string}, fbq?: {callMethod?: unknown}}} */ (
    window
  );
  return (
    (clarity.isEligible() && !trackers.clarity?.v) ||
    (pixel.isEligible() && !trackers.fbq?.callMethod)
  );
}

/** @param {HTMLAnchorElement} link - Link de compra identificado pelo atributo de posição. */
function handleCheckout(link) {
  const position = CTA_POSITIONS.find((value) => value === link.dataset.posicao);
  if (!position || CONFIG.checkout.confirmedUrl !== true) return;
  link.href = buildCheckoutUrl(campaignParams.readCampaignParams());
  trackCheckoutStart(position);
  // Enquanto a fila vive só nesta página, o navegador abre a Hotmart em outra aba sem esperar pelo SDK.
  if (isTrackerPending()) {
    link.target = "_blank";
    setTimeout(() => link.removeAttribute("target"), 0);
  }
}

/**
 * A captura funciona também nos links pré-renderizados, antes do React.
 * @param {MouseEvent} event - Clique normal, teclado ou botão central.
 */
export function trackLink(event) {
  if (event.defaultPrevented || event.button !== (event.type === "auxclick" ? 1 : 0)) return;
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (!link) return;
  if (link.matches("#inicio .painel__rodape a")) clarity.sendEvent("clicou_rolar");
  if (link.origin === DEMO_ORIGIN) clarity.sendEvent("clicou_demo");
  if (link.hasAttribute("data-posicao") && link.getAttribute("aria-busy") !== "true")
    handleCheckout(link);
}

let isVideoStartTracked = false;

export function trackVideoStart() {
  if (isVideoStartTracked) return;
  isVideoStartTracked = true;
  clarity.sendEvent("iniciou_video");
}

/** @param {number} faqPosition - Posição da pergunta, começando em 1. */
export function trackFaqOpen(faqPosition) {
  clarity.setTag("pergunta", String(faqPosition));
  clarity.sendEvent("abriu_faq");
}

/**
 * Liga a medição: o orquestrador dos rastreadores e o alcance das seções (ver `createReach`). O orquestrador assina o
 * consentimento ANTES do alcance: na mesma resposta, os scripts já estão na página quando o alcance decide se cria o observador.
 * @param {import("./contracts.js").ReachById} [reachById={}] - Mapa de alcance das seções.
 * @returns {() => void} Desliga a medicao: cancela as duas assinaturas e desconecta o observador.
 */
export function startMeasurement(reachById = {}) {
  const cancelTrackers = consent.subscribeToConsent(loadTrackers);
  loadTrackers();
  const stopReach = reach.startMeasurement(reachById);
  return () => {
    cancelTrackers();
    stopReach();
  };
}
