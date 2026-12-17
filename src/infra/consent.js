import { useSyncExternalStore } from "react";
import { readLocalValue, writeLocalValue } from "./storage.js";

// No localStorage (decisão do dono em 16/12/2026): a resposta vale entre visitas, e o aviso não volta a cada aba nova. Trocar a
// resposta é pelo "Gerenciar cookies" do rodapé (`answerConsent(null)`).
const CONSENT_STORAGE_KEY = "fluor:consent";

/* -------------------------------------------------------------------------
   Consentimento
   ------------------------------------------------------------------------- */

// No servidor e na hidratação vale "sem aviso e sem doca": a resposta real só se lê no navegador.
const getServerConsent = () => false;

/**
 * Fábrica do consentimento: guarda a resposta do visitante e avisa os assinantes quando ela muda.
 * @returns {{readConsent: () => (boolean|null), subscribeToConsent: (subscriber: () => void) => () => void, useConsent: () => (boolean|null), answerConsent: (accepted: unknown) => void}} A porta do consentimento.
 */
export function createConsent() {
  /** @type {boolean|null|undefined} */
  let consent; // undefined = ainda não lido; depois true | false | null (sem resposta)
  const subscribers = new Set();

  /**
   * true | false | null. Valor estavel entre chamadas: serve de snapshot a `useSyncExternalStore`.
   * @returns {boolean|null} A resposta gravada, ou `null` quando o visitante ainda não respondeu.
   */
  function readConsent() {
    if (consent === undefined) {
      const stored = readLocalValue(CONSENT_STORAGE_KEY);
      consent = typeof stored === "boolean" ? stored : null;
    }
    return consent ?? null;
  }

  /**
   * Avisa quando o visitante responde. Devolve o cancelamento.
   * @param {() => void} subscriber - Função chamada a cada resposta do visitante.
   * @returns {() => void} Cancela a assinatura.
   */
  function subscribeToConsent(subscriber) {
    subscribers.add(subscriber);
    return () => subscribers.delete(subscriber);
  }

  /**
   * A resposta (true | false | null) para os componentes: o aviso e a doca leem daqui.
   * @returns {boolean|null} A resposta atual do visitante.
   */
  function useConsent() {
    return useSyncExternalStore(subscribeToConsent, readConsent, getServerConsent);
  }

  /**
   * A única porta de entrada da resposta: grava, e quem assina (aviso, doca, alcance) reage.
   * `null` reabre a pergunta (o aviso volta e a medição para até nova resposta); qualquer outro
   * valor que não seja `true` conta como recusa.
   * @param {unknown} accepted - `true` quando o visitante aceitou; `null` para reabrir a escolha; qualquer outro valor é recusa.
   * @returns {void}
   */
  function answerConsent(accepted) {
    consent = accepted === null ? null : accepted === true;
    writeLocalValue(CONSENT_STORAGE_KEY, consent);
    for (const subscriber of [...subscribers]) {
      try {
        subscriber();
      } catch (error) {
        console.error(error);
      }
    }
  }

  return { readConsent, subscribeToConsent, useConsent, answerConsent };
}
