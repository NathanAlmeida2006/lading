import { CONFIG } from "./config.js";

const SDK_URL = "https://checkout.hotmart.com/lib/hotmart-checkout-elements.js";
const SDK_TIMEOUT_MS = 6000;
const CHECKOUT_TIMEOUT_MS = 15000;

/**
 * @typedef HotmartOptions Opções do Checkout Elements.
 * @property {string} offer
 * @property {string} locale
 * @property {{sck: string}|undefined} prefilledInfo
 * @property {Record<string, string>} visibilityOptions
 * @property {() => void} onLoad
 * @property {() => void} onLoadDataError
 */

/** @typedef {{init: (mode: "inlineCheckout", options: HotmartOptions) => {mount: (container: HTMLElement) => void}}} HotmartSdk */

/** @type {Promise<HotmartSdk>|undefined} */
let sdkLoad;
let paymentConnectionPrepared = false;

/** Abre a conexão do formulário em paralelo com o carregamento do SDK. */
function preparePaymentConnection() {
  if (paymentConnectionPrepared) return;
  paymentConnectionPrepared = true;

  const connection = document.createElement("link");
  connection.rel = "preconnect";
  connection.href = new URL(CONFIG.checkout.url).origin;

  document.head.append(connection);
}

/** @returns {HotmartSdk|undefined} O SDK, quando o script oficial está disponível. */
function getSdk() {
  const { checkoutElements } = /** @type {Window & {checkoutElements?: HotmartSdk}} */ (window);
  return typeof checkoutElements?.init === "function" ? checkoutElements : undefined;
}

/** @returns {Promise<HotmartSdk>} O mesmo carregamento para todos os CTAs. */
function loadSdk() {
  const installed = getSdk();
  if (installed) return Promise.resolve(installed);
  if (sdkLoad) return sdkLoad;

  sdkLoad = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;

    /** @param {HotmartSdk|undefined} sdk */
    const finish = (sdk) => {
      clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
      if (sdk) {
        resolve(sdk);
      } else {
        script.remove();
        reject(new Error("hotmart_sdk_unavailable"));
      }
    };
    const timeout = setTimeout(() => finish(undefined), SDK_TIMEOUT_MS);
    script.onload = () => finish(getSdk());
    script.onerror = () => finish(undefined);
    document.head.append(script);
  }).catch((error) => {
    sdkLoad = undefined;
    throw error;
  });
  return sdkLoad;
}

/**
 * Monta a oferta oficial, com os parâmetros já validados pelo link de compra.
 * @param {HTMLElement} container - Área reservada para o iframe da Hotmart.
 * @param {URL} checkoutUrl - URL produzida por `buildCheckoutUrl`.
 * @param {AbortSignal} signal - Encerra a montagem se a interface for desmontada.
 * @returns {Promise<void>} Resolve quando a Hotmart confirma o carregamento.
 */
export async function mountHotmartCheckout(container, checkoutUrl, signal) {
  preparePaymentConnection();
  const sdk = await loadSdk();
  if (signal.aborted) throw new Error("hotmart_checkout_cancelled");

  const { off, checkoutMode, sck, ...campaign } = Object.fromEntries(checkoutUrl.searchParams);
  return new Promise((resolve, reject) => {
    let pending = true;

    /** @param {Error} [error] */
    const finish = (error) => {
      if (!pending) return;
      pending = false;
      clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      if (error) {
        container.replaceChildren();
        reject(error);
      } else {
        resolve();
      }
    };
    const abort = () => finish(new Error("hotmart_checkout_cancelled"));
    const timeout = setTimeout(
      () => finish(new Error("hotmart_checkout_timeout")),
      CHECKOUT_TIMEOUT_MS,
    );
    signal.addEventListener("abort", abort, { once: true });

    try {
      const checkout = sdk.init("inlineCheckout", {
        offer: CONFIG.checkout.offerCode,
        locale: "pt_BR",
        prefilledInfo: sck ? { sck } : undefined,
        visibilityOptions: campaign,
        onLoad: () => finish(),
        onLoadDataError: () => finish(new Error("hotmart_checkout_unavailable")),
      });
      checkout.mount(container);
      const iframe = container.querySelector("iframe");
      if (iframe) iframe.title = "Pagamento do Protocolo Lithium na Hotmart";
      else finish(new Error("hotmart_checkout_unavailable"));
    } catch (cause) {
      finish(new Error("hotmart_checkout_unavailable", { cause }));
    }
  });
}
