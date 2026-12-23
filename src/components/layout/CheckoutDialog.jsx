import { useEffect, useRef, useState } from "react";
import { CONFIG } from "../../infra/config.js";
import { CTA_POSITIONS } from "../../infra/contracts.js";
import { mountHotmartCheckout } from "../../infra/hotmart.js";
import { buildCheckoutUrl, useCampaignParams } from "../../infra/instrumentation.js";

/** @param {MouseEvent} event */
function findPurchaseLink(event) {
  const { target, button, ctrlKey, metaKey, shiftKey, altKey, defaultPrevented } = event;
  // Os cliques modificados mantêm o destino nativo do link.
  if (defaultPrevented || button !== 0 || ctrlKey || metaKey || shiftKey || altKey) return null;
  const link = target instanceof Element ? target.closest("a[data-posicao]") : null;
  if (!(link instanceof HTMLAnchorElement)) return null;
  return CTA_POSITIONS.some((position) => position === link.dataset.posicao) ? link : null;
}

/** @returns {JSX.Element} Um checkout compartilhado pelos botões de compra. */
export function CheckoutDialog() {
  const dialogRef = useRef(/** @type {HTMLDialogElement|null} */ (null));
  const containerRef = useRef(/** @type {HTMLDivElement|null} */ (null));
  const [status, setStatus] = useState("loading");
  const checkoutHref = buildCheckoutUrl(useCampaignParams());

  useEffect(() => {
    const dialog = dialogRef.current;
    const container = containerRef.current;
    if (!CONFIG.checkout.confirmedUrl || !dialog?.showModal || !container) return;

    const checkoutUrl = new URL(checkoutHref);
    const scope = new AbortController();
    const page = document.documentElement;
    /** @type {HTMLAnchorElement|null} */
    let trigger = null;
    /** @type {Promise<void>|undefined} */
    let attempt;

    function loadCheckout() {
      if (attempt) return;
      setStatus("loading");
      attempt = mountHotmartCheckout(container, checkoutUrl, scope.signal).then(
        () => {
          if (!scope.signal.aborted) setStatus("ready");
        },
        () => {
          attempt = undefined;
          if (!scope.signal.aborted) setStatus("failed");
        },
      );
    }

    /** @param {MouseEvent} event */
    function openFromLink(event) {
      const link = findPurchaseLink(event);
      if (!link || link.origin !== checkoutUrl.origin || link.pathname !== checkoutUrl.pathname)
        return;

      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          // Quando o diálogo não pode abrir, o navegador segue o link da Hotmart.
          return;
        }
        trigger = link;
        page.classList.add("checkout-open");
      }
      event.preventDefault();
      loadCheckout();
    }

    function restorePage() {
      if (dialog.open) return;
      page.classList.remove("checkout-open");
      trigger?.focus({ preventScroll: true });
      trigger = null;
    }

    document.addEventListener("click", openFromLink);
    dialog.addEventListener("close", restorePage);
    return () => {
      document.removeEventListener("click", openFromLink);
      dialog.removeEventListener("close", restorePage);
      scope.abort();
      if (dialog.open) dialog.close();
      restorePage();
      container.replaceChildren();
    };
  }, [checkoutHref]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="checkout-title"
      data-lenis-prevent
      className="m-auto hidden h-screen max-h-none w-full max-w-none overflow-hidden bg-surface-1 text-bone open:block supports-[height:100dvh]:h-dvh sm:h-[min(88vh,56rem)] sm:w-[calc(100%-var(--space-7))] sm:max-w-3xl sm:rounded-dialog sm:border sm:border-line-strong sm:supports-[height:100dvh]:h-[min(88dvh,56rem)] backdrop:bg-void/80 motion-safe:open:[animation:reveal_var(--motion-slow)_var(--ease-default)]"
    >
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-4 pt-[max(var(--space-3),env(safe-area-inset-top))] pb-3 sm:px-6">
          <div className="min-w-0 border-l-2 border-accent pl-3">
            <h2 id="checkout-title" className="font-secondary text-h2 uppercase">
              Finalizar compra
            </h2>
            <p className="font-tertiary text-caption text-silver">Pagamento pela Hotmart</p>
          </div>
          <button
            type="button"
            aria-label="Fechar checkout"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-control border border-line-strong bg-surface-2 text-bone hover:border-silver focus-visible:border-silver focus-visible:-outline-offset-2"
          >
            <span aria-hidden="true" className="text-h2 leading-none">
              &times;
            </span>
          </button>
        </header>

        <div className="relative min-h-0 flex-1">
          <div
            ref={containerRef}
            inert={status !== "ready"}
            aria-busy={status === "loading"}
            className="h-full overflow-y-auto overscroll-contain bg-bone-pure [&>iframe]:min-h-full! [&>iframe]:min-w-0!"
          />
          {status !== "ready" && (
            <div
              role="status"
              className="absolute inset-0 grid place-content-center gap-3 bg-surface-1 p-6 text-center font-tertiary text-body text-bone"
            >
              {status === "loading" && (
                <span
                  aria-hidden="true"
                  className="mx-auto size-6 rounded-full border-2 border-line-strong border-t-accent motion-safe:animate-spin"
                />
              )}
              <p>
                {status === "loading"
                  ? "Abrindo o checkout da Hotmart…"
                  : "Não foi possível carregar o checkout. Continue pelo link abaixo."}
              </p>
            </div>
          )}
        </div>

        <footer className="flex shrink-0 justify-center border-t border-line px-4 pb-[max(var(--space-1),env(safe-area-inset-bottom))] sm:justify-end sm:px-6">
          <a
            href={checkoutHref}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center gap-2 px-2 font-tertiary text-caption text-bone underline underline-offset-4"
          >
            Abrir na Hotmart <span aria-hidden="true">↗</span>
          </a>
        </footer>
      </div>
    </dialog>
  );
}
