import { CONFIG } from "./config.js";
import { readLocalValue, writeLocalValue } from "./storage.js";

const SECOND_MS = 1000;
const DAY_MS = 24 * 60 * 60 * SECOND_MS;
const STORAGE_KEY = `fluor:checkout-deadline:${CONFIG.checkout.offerCode}`;

/** @type {number|undefined} */
let rememberedDeadline;

function readDeadline() {
  const value = readLocalValue(STORAGE_KEY);
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

/**
 * Conta a partir da primeira abertura. Um prazo vencido continua guardado.
 * @param {(secondsLeft: number) => void} onTick - Exibe os segundos restantes, inclusive zero.
 * @param {() => number} [now] - Relógio em milissegundos, injetável para os testes.
 * @returns {() => void} Para de atualizar quando o modal fecha.
 */
export function watchCheckoutCountdown(onTick, now = Date.now) {
  const stored = readDeadline();
  let deadline = Math.min(stored ?? Infinity, rememberedDeadline ?? Infinity, now() + DAY_MS);
  rememberedDeadline = deadline;
  if (stored !== deadline) writeLocalValue(STORAGE_KEY, deadline);

  /** @type {ReturnType<typeof setTimeout>|undefined} */
  let timer;

  function update() {
    clearTimeout(timer);
    const remainingMs = Math.max(0, deadline - now());
    onTick(Math.ceil(remainingMs / SECOND_MS));
    if (remainingMs > 0 && !document.hidden) {
      timer = setTimeout(update, remainingMs % SECOND_MS || SECOND_MS);
    }
  }

  /** @param {StorageEvent} event */
  function syncDeadline(event) {
    if (event.key !== STORAGE_KEY) return;
    const shared = readDeadline();
    if (!shared || shared === deadline) return;
    // Se duas abas iniciarem juntas, a abertura mais antiga prevalece.
    if (shared > deadline) {
      writeLocalValue(STORAGE_KEY, deadline);
      return;
    }
    rememberedDeadline = deadline = shared;
    update();
  }

  document.addEventListener("visibilitychange", update);
  window.addEventListener("storage", syncDeadline);
  update();
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", update);
    window.removeEventListener("storage", syncDeadline);
  };
}
