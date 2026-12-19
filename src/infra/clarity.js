import { CONFIG } from "./config.js";
import { expireCookies } from "./storage.js";

/* -------------------------------------------------------------------------
   Microsoft Clarity
   ------------------------------------------------------------------------- */

/** @typedef {((...args: unknown[]) => void) & {q?: unknown[]}} ClarityFunction O `clarity` do snippet da Microsoft: guarda as chamadas em `q` até o script carregar. */

// O id vira parte da URL do script: só letras e números entram.
const CLARITY_ID_PATTERN = /^[a-z0-9]+$/i;
const CLARITY_COOKIE_NAMES = ["_clck", "_clsk"];

const getClarityId = () => String(CONFIG.clarity.id ?? "").trim();

/**
 * A janela com o global do Clarity, ainda `unknown`: vem de fora do código.
 * @returns {Window & {clarity?: unknown}} A janela.
 */
const getTrackerWindow = () => window;

/**
 * O `clarity` da página, só se for função.
 * @returns {ClarityFunction|undefined} O `clarity`, ou `undefined` quando não há função.
 */
function getClarity() {
  const candidate = getTrackerWindow().clarity;
  return typeof candidate === "function" ? /** @type {ClarityFunction} */ (candidate) : undefined;
}

/**
 * Fábrica do Clarity: injeta o script uma vez por carga, SEM esperar o aviso, e envia tags e eventos. O Clarity grava a
 * sessão (replay) e o mapa de calor; quem decide se ele usa cookies é a Consent API v2: sem aceite, tudo fica `denied` (anônimo, sem
 * `_clck` e `_clsk`) e só `analytics_Storage` passa a `granted` no aceite. `ad_Storage` fica sempre `denied`: a landing não usa
 * os anúncios da Microsoft.
 * @param {() => (boolean|null)} readConsent - Lê a resposta do consentimento; só `true` libera os cookies de análise.
 * @param {() => Record<string, string|undefined>} [getTags] - Tags a gravar na sessão ao carregar (`{criativo: utm_content}`); valor vazio é ignorado.
 * @returns {import("./contracts.js").ClarityPort} A porta do Clarity.
 */
export function createClarity(readConsent, getTags = () => ({})) {
  let isInjected = false; // o script que ESTE módulo põe na página; `window.clarity` alheio não conta
  let hasFailed = false; // o script não carregou (bloqueado): o stub enfileiraria para sempre
  let isGranted = false;
  let hasTagged = false;
  let hasWarned = false;

  /**
   * @param {boolean} [isForSending=true] - `false` para só carregar; `true` (padrão) para enviar.
   * @returns {boolean} `true` quando o Clarity pode carregar ou enviar. Não depende do aviso: a coleta anônima é o padrão.
   */
  function isEligible(isForSending = true) {
    if (!CLARITY_ID_PATTERN.test(getClarityId())) return false;
    return !isForSending || (isInjected && !hasFailed && getClarity() !== undefined);
  }

  /**
   * Envia o estado de cookies ao Clarity (Consent API v2).
   * @param {boolean} isAnalyticsGranted - `true` libera os cookies de análise; `false` os nega.
   * @returns {void}
   */
  function sendConsent(isAnalyticsGranted) {
    isGranted = isAnalyticsGranted;
    try {
      getClarity()?.("consentv2", {
        ad_Storage: "denied",
        analytics_Storage: isAnalyticsGranted ? "granted" : "denied",
      });
    } catch {
      /* o tracker não derruba a página */
    }
  }

  /** @param {boolean|null} consent - Resposta lida antes de iniciar o SDK. */
  function injectClarity(consent) {
    if (getTrackerWindow().clarity) return false; // clarity de outra origem: este módulo não assume o que não carregou
    try {
      // Um cookie antigo pode restaurar o aceite dentro do SDK mesmo com track=false.
      // Sem resíduos, nem mesmo uma expiração deve ser escrita na inicialização.
      if (consent !== true) expireCookies(CLARITY_COOKIE_NAMES, true);
      const clarity = /** @type {ClarityFunction} */ (
        function () {
          (clarity.q = clarity.q || []).push(arguments);
        }
      );
      getTrackerWindow().clarity = clarity;
      sendConsent(consent === true);
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.clarity.ms/tag/${getClarityId()}`;
      script.onerror = () => {
        hasFailed = true;
        console.warn("[Clarity] Script blocked or unavailable");
      };
      document.head.appendChild(script);
      return true;
    } catch {
      hasFailed = true;
      console.warn("[Clarity] Initialization failed");
      return false;
    }
  }

  /**
   * A configuração pública do projeto desativa cookies por padrão. Enfileira somente a
   * decisão vigente antes da injeção. Ao revogar, o SDK reinicia a coleta sem cookies.
   * @returns {void}
   */
  function loadClarity() {
    const consent = readConsent();
    if (!isEligible(false)) {
      if (!hasWarned) {
        hasWarned = true;
        console.warn("[Clarity] Invalid or missing VITE_CLARITY_ID");
      }
      return;
    }
    if (!isInjected) {
      isInjected = injectClarity(consent);
      if (!isInjected) return;
    }
    const wasGranted = isGranted;
    if ((consent === true) !== isGranted) sendConsent(consent === true);
    if (wasGranted && !isGranted) {
      expireCookies(CLARITY_COOKIE_NAMES);
      hasTagged = false;
    }
    if (!hasTagged) {
      hasTagged = true;
      for (const [key, value] of Object.entries(getTags())) setTag(key, value);
    }
  }

  /**
   * @param {string} key - Nome da tag (filtro no painel do Clarity).
   * @param {string|undefined} value - Valor da tag.
   * @returns {void}
   */
  function setTag(key, value) {
    try {
      if (value && isEligible()) getClarity()?.("set", key, value);
    } catch {
      /* o tracker não derruba a página */
    }
  }

  /**
   * @param {string} name - Nome do evento personalizado.
   * @returns {void}
   */
  function sendEvent(name) {
    try {
      if (isEligible()) getClarity()?.("event", name);
    } catch {
      /* o tracker não derruba a página */
    }
  }

  return { isEligible, loadClarity, setTag, sendEvent };
}
