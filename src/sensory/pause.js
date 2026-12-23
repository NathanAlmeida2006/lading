/**
 * Pausa de movimento pelo visitante (WCAG 2.2.2): seta, campos de pontos
 * e as pontas soltas andam sozinhos por mais de 5 s, ao lado do texto. Quem não usa
 * `prefers-reduced-motion` ainda precisa de um jeito de parar.
 *
 * Um estado só, fora do React: o laço de cada canvas vive fora da árvore.
 * O CSS lê o atributo `data-pausado` do <html> (styles/residual.css).
 */
let isPausedByUser = false;
const listeners = new Set();
const checkoutListeners = new Set();
let checkoutOpen = false;

/** @returns {boolean} Se a página está coberta pelo checkout. */
export const isCheckoutOpen = () => checkoutOpen;

/**
 * @param {boolean} open - Estado efetivo do diálogo, independente da pausa do visitante.
 * @returns {void}
 */
export function setCheckoutOpen(open) {
  if (checkoutOpen === open) return;
  checkoutOpen = open;
  document.documentElement.classList.toggle("checkout-open", open);
  for (const listener of checkoutListeners) listener(open);
}

/**
 * @param {(open: boolean) => void} listener - Reage à cobertura da página pelo checkout.
 * @returns {() => void} Cancela a assinatura.
 */
export function subscribeToCheckout(listener) {
  checkoutListeners.add(listener);
  return () => checkoutListeners.delete(listener);
}

/**
 * Se o visitante pausou as animações.
 * @returns {boolean} true quando a pausa está ligada.
 */
export const isPaused = () => isPausedByUser;

/**
 * Liga ou desliga a pausa, marca o `<html>` e avisa os ouvintes.
 * @param {boolean} value - Novo estado da pausa.
 */
export function setPaused(value) {
  const next = Boolean(value);
  if (isPausedByUser === next) return;
  isPausedByUser = next;
  document.documentElement.toggleAttribute("data-pausado", next);
  for (const listener of listeners) listener(next);
}

/**
 * Avisa quando a pausa muda. Devolve a função que cancela.
 * @param {(isPaused: boolean) => void} listener - Chamado com o novo estado.
 * @returns {() => void} Função que remove o listener.
 */
export function subscribeToPause(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
