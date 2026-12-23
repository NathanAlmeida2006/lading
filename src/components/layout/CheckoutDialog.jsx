import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ENVELOPE, GRAIN, padTwoDigits, PANEL_LAYOUT } from "../../app/ui.js";
import { watchCheckoutCountdown } from "../../infra/checkoutCountdown.js";
import { CONFIG } from "../../infra/config.js";
import { CTA_POSITIONS } from "../../infra/contracts.js";
import { mountHotmartCheckout } from "../../infra/hotmart.js";
import { buildCheckoutUrl, useCampaignParams } from "../../infra/instrumentation.js";
import { setCheckoutOpen } from "../../sensory/pause.js";
import { Frame } from "../ui/Frame.jsx";
import { Thread } from "../ui/Thread.jsx";
import { FloatingTips } from "../visuals/CoverBackground.jsx";

const loadModel = () => import("../../sections/video/Model3D.jsx");
const CheckoutModel = lazy(() =>
  loadModel()
    .then(({ Model3D }) => ({ default: Model3D }))
    // O checkout continua disponível se o ornamento não carregar.
    .catch(() => ({ default: () => null })),
);

/** @returns {JSX.Element} Um checkout compartilhado pelos botões de compra. */
export function CheckoutDialog() {
  const dialogRef = useRef(/** @type {HTMLDialogElement|null} */ (null));
  const containerRef = useRef(/** @type {HTMLDivElement|null} */ (null));
  const scrollerRef = useRef(/** @type {HTMLDivElement|null} */ (null));
  const offerRef = useRef(/** @type {HTMLElement|null} */ (null));
  const paymentRef = useRef(/** @type {HTMLDivElement|null} */ (null));
  const [isOpen, setIsOpen] = useState(false);
  const [isAtPayment, setIsAtPayment] = useState(false);
  const [feedback, setFeedback] = useState(/** @type {"idle"|"waiting"|"failed"} */ ("idle"));
  const checkoutHref = buildCheckoutUrl(useCampaignParams());

  useEffect(() => {
    const dialog = dialogRef.current;
    const container = containerRef.current;
    if (!CONFIG.checkout.confirmedUrl || !dialog?.showModal || !container) return;

    const checkoutUrl = new URL(checkoutHref);
    const scope = new AbortController();
    /** @type {HTMLAnchorElement|null} */
    let trigger = null;
    /** @type {HTMLAnchorElement|null} */
    let pendingTrigger = null;
    /** @type {Promise<boolean>|undefined} */
    let attempt;
    let hasStartedCheckout = false;
    const fold = document.getElementById("inicio");
    const offer = document.getElementById("oferta");
    const checkoutObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver((entries) => {
            // A doca de compra pode aparecer assim que a primeira seção sai da tela.
            if (
              entries.some(({ target, isIntersecting }) =>
                target === fold ? !isIntersecting : isIntersecting,
              )
            )
              prepareCheckout();
          })
        : null;

    /** @param {EventTarget|null} target */
    function findPurchaseLink(target) {
      const link = target instanceof Element ? target.closest("a[data-posicao]") : null;
      if (!(link instanceof HTMLAnchorElement)) return null;
      if (link.origin !== checkoutUrl.origin || link.pathname !== checkoutUrl.pathname) return null;
      return CTA_POSITIONS.some((position) => position === link.dataset.posicao) ? link : null;
    }

    /** @param {Event} event */
    function prepareFromLink({ target }) {
      if (
        findPurchaseLink(target) ||
        (target instanceof Element && target.closest('a[href="#oferta"]'))
      ) {
        prepareCheckout();
      }
    }

    function prepareCheckout() {
      if (!hasStartedCheckout) void loadCheckout();
    }

    function loadCheckout() {
      if (attempt) return attempt;
      hasStartedCheckout = true;
      checkoutObserver?.disconnect();
      // O ornamento reaproveita o cache da prévia e nunca atrasa a confirmação da Hotmart.
      void loadModel()
        .then(({ prepareModel }) => prepareModel("dumbbell"))
        .catch(() => {
          // A montagem do modelo ainda pode tentar de novo após a remoção do cache.
          console.warn("checkout_model_preload_failed");
        });
      attempt = mountHotmartCheckout(container, checkoutUrl, scope.signal).then(
        () => true,
        () => {
          attempt = undefined;
          return false;
        },
      );
      return attempt;
    }

    function clearPendingTrigger() {
      pendingTrigger?.removeAttribute("aria-busy");
      pendingTrigger = null;
    }

    /** @param {HTMLAnchorElement} link */
    async function revealCheckout(link) {
      pendingTrigger = link;
      link.setAttribute("aria-busy", "true");
      setFeedback("waiting");

      const ready = await loadCheckout();
      if (scope.signal.aborted || pendingTrigger !== link) return;
      clearPendingTrigger();
      if (!ready) {
        setFeedback("failed");
        return;
      }

      setFeedback("idle");
      dialog.inert = false;
      try {
        dialog.showModal();
      } catch {
        dialog.inert = true;
        window.location.assign(link.href);
        return;
      }
      trigger = link;
      setCheckoutOpen(true);
      setIsOpen(true);
    }

    /** @param {MouseEvent} event */
    function openFromLink(event) {
      const { target, button, ctrlKey, metaKey, shiftKey, altKey, defaultPrevented } = event;
      // Os cliques modificados mantêm o destino nativo do link.
      if (defaultPrevented || button !== 0 || ctrlKey || metaKey || shiftKey || altKey) return;
      const link = findPurchaseLink(target);
      if (!link) return;

      event.preventDefault();
      if (!pendingTrigger && !dialog.open) void revealCheckout(link);
    }

    /** @param {KeyboardEvent} event */
    function cancelWaiting(event) {
      if (event.key !== "Escape" || !pendingTrigger) return;
      clearPendingTrigger();
      setFeedback("idle");
    }

    function restorePage() {
      if (dialog.open) return;
      dialog.inert = true;
      setCheckoutOpen(false);
      if (!scope.signal.aborted) setIsOpen(false);
      trigger?.focus({ preventScroll: true });
      trigger = null;
    }

    if (fold) checkoutObserver?.observe(fold);
    if (offer) checkoutObserver?.observe(offer);
    document.addEventListener("pointerover", prepareFromLink);
    document.addEventListener("focusin", prepareFromLink);
    document.addEventListener("click", openFromLink);
    document.addEventListener("keydown", cancelWaiting);
    dialog.addEventListener("close", restorePage);
    return () => {
      checkoutObserver?.disconnect();
      document.removeEventListener("pointerover", prepareFromLink);
      document.removeEventListener("focusin", prepareFromLink);
      document.removeEventListener("click", openFromLink);
      document.removeEventListener("keydown", cancelWaiting);
      dialog.removeEventListener("close", restorePage);
      clearPendingTrigger();
      scope.abort();
      if (dialog.open) dialog.close();
      restorePage();
      container.replaceChildren();
    };
  }, [checkoutHref]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const offer = offerRef.current;
    const payment = paymentRef.current;
    if (!isOpen || !dialog || !scroller || !offer || !payment) return;

    let frame = 0;
    let compactAt = 0;
    let expandAt = 0;
    /** @type {boolean|undefined} */
    let compact;

    function updateHeader() {
      frame = 0;
      const top = scroller.scrollTop;
      const next = top > 1 && top >= (compact ? expandAt : compactAt);
      if (next === compact) return;
      compact = next;
      setIsAtPayment(next);
    }

    function scheduleUpdate() {
      if (!frame) frame = requestAnimationFrame(updateHeader);
    }

    function measure() {
      // As medidas internas do conteúdo e a altura do diálogo independem da animação do cabeçalho.
      const viewportHeight = dialog.clientHeight;
      const paymentStart = payment.offsetTop;
      const lastScroll = paymentStart + payment.offsetHeight - viewportHeight;
      compactAt = Math.max(1, Math.min(paymentStart - viewportHeight * 0.55, lastScroll));
      expandAt = Math.max(1, compactAt - viewportHeight * 0.12);
      scheduleUpdate();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(dialog);
    observer.observe(offer);
    observer.observe(payment);
    scroller.addEventListener("scroll", scheduleUpdate, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", scheduleUpdate);
      cancelAnimationFrame(frame);
    };
  }, [isOpen]);

  function goToPayment() {
    const payment = paymentRef.current;
    payment?.focus({ preventScroll: true });
    payment?.scrollIntoView({ block: "start" });
  }

  const headerCopy = `col-span-2 grid min-w-0 overflow-hidden pr-14 motion-safe:transition-[grid-template-rows,opacity,translate,visibility] motion-safe:duration-(--motion-base) motion-safe:ease-(--ease-default) md:col-span-1 md:col-start-1 md:pr-0 ${isAtPayment ? "invisible grid-rows-[0fr] -translate-y-1 opacity-0" : "grid-rows-[1fr]"}`;

  return (
    <>
      <p
        role="status"
        className={
          feedback === "failed"
            ? "pointer-events-none fixed inset-x-4 top-[max(var(--space-4),env(safe-area-inset-top))] z-20 mx-auto max-w-sm rounded-detail border border-line-strong bg-void p-3 text-center font-tertiary text-caption text-bone shadow-lg"
            : "sr-only"
        }
      >
        {feedback === "waiting" && "Preparando o pagamento…"}
        {feedback === "failed" &&
          "Não foi possível preparar o pagamento. Use o botão de compra para tentar novamente."}
      </p>
      {/* A janela fechada mantém o espaço do formulário e fica fora da navegação. */}
      <dialog
        ref={dialogRef}
        inert={!isOpen}
        aria-labelledby="checkout-title"
        aria-describedby="checkout-provider"
        data-lenis-prevent
        className="m-auto block h-screen max-h-none w-full max-w-none overflow-hidden bg-surface-1 text-bone not-open:pointer-events-none not-open:invisible not-open:fixed not-open:inset-0 supports-[height:100dvh]:h-dvh backdrop:bg-void/80 motion-safe:open:[animation:reveal_var(--motion-slow)_var(--ease-default)]"
      >
        <div className="flex h-full flex-col">
          {/* A altura acompanha as linhas do título. O restante da transição usa opacidade e translação. */}
          <header className="shrink-0 border-b border-line-strong bg-void [contain:layout]">
            <div
              className={`${ENVELOPE} relative grid grid-cols-[minmax(0,1fr)_auto] items-center pt-[max(var(--space-3),env(safe-area-inset-top))] pb-3 md:grid-cols-[minmax(0,1fr)_auto_auto] md:gap-x-5`}
            >
              <div className={`row-start-1 ${headerCopy}`}>
                <div className="min-h-0 overflow-hidden">
                  <h2
                    id="checkout-title"
                    className="flex min-h-11 items-center font-secondary text-h2-large leading-none font-extrabold uppercase md:text-h1"
                  >
                    Finalizar compra
                  </h2>
                </div>
              </div>
              <div className={`row-start-2 ${headerCopy}`}>
                <div className="min-h-0 overflow-hidden">
                  <p
                    id="checkout-provider"
                    className="pt-1 pb-3 font-tertiary text-caption text-silver md:pb-0"
                  >
                    Pagamento pela <strong className="font-semibold text-bone">Hotmart</strong>
                  </p>
                </div>
              </div>
              {isOpen && <CheckoutCountdown isCompact={isAtPayment} />}
              <button
                type="button"
                aria-label="Fechar checkout"
                autoFocus
                onClick={() => dialogRef.current?.close()}
                className="absolute top-[max(var(--space-3),env(safe-area-inset-top))] right-(--page-gutter) grid size-11 cursor-pointer place-items-center rounded-control border border-line-strong bg-surface-2 text-bone transition-colors hover:border-silver hover:bg-void focus-visible:-outline-offset-2 md:static md:col-start-3 md:row-start-1"
              >
                <svg
                  aria-hidden="true"
                  className="block size-5"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M5 5l10 10M15 5L5 15" />
                </svg>
              </button>
            </div>
          </header>

          <div
            ref={scrollerRef}
            className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain [contain:size_layout] [overflow-anchor:none]"
          >
            <CheckoutOffer ref={offerRef} isOpen={isOpen} onGoToPayment={goToPayment} />
            <div
              ref={paymentRef}
              role="region"
              aria-label="Formulário de pagamento"
              tabIndex={-1}
              className="mx-auto w-full max-w-3xl pb-[env(safe-area-inset-bottom)] [contain:layout] focus-visible:-outline-offset-2"
            >
              <div
                ref={containerRef}
                className="bg-bone-pure [&>iframe]:block! [&>iframe]:w-full! [&>iframe]:min-h-80! [&>iframe]:min-w-0!"
              />
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

/**
 * @param {{isCompact: boolean}} props - Mantém o cronômetro visível na linha do botão de fechar.
 * @returns {JSX.Element|null} O cronômetro do cabeçalho enquanto o modal está aberto.
 */
function CheckoutCountdown({ isCompact }) {
  const [remaining, setRemaining] = useState(/** @type {number|null} */ (null));

  useEffect(() => watchCheckoutCountdown(setRemaining), []);
  if (remaining === null) return null;
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;

  return (
    <div
      className={`col-span-2 row-start-3 flex min-h-11 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-detail border border-line bg-surface-1 px-3 py-2 md:col-span-1 md:col-start-2 md:row-start-1 ${isCompact ? "mr-14 justify-self-start md:mr-0" : ""}`}
    >
      {remaining > 0 && (
        <>
          <span className="font-tertiary text-caption text-silver">Tempo restante</span>
          <span
            role="timer"
            aria-label="Tempo restante da promoção"
            className="font-secondary text-h3 leading-none font-extrabold text-bone tabular-nums"
          >
            {[hours, minutes, seconds].map(padTwoDigits).join(":")}
          </span>
        </>
      )}
      <p
        role="status"
        className={remaining === 0 ? "font-tertiary text-caption text-bone" : "sr-only"}
      >
        {remaining === 0 ? "Promoção irá expirar em breve" : ""}
      </p>
    </div>
  );
}

/**
 * @param {{ref: import("react").Ref<HTMLElement>, isOpen: boolean, onGoToPayment: () => void}} props - Visibilidade e navegação no modal.
 * @returns {JSX.Element} O resumo da oferta acima do formulário.
 */
function CheckoutOffer({ ref, isOpen, onGoToPayment }) {
  return (
    <section
      ref={ref}
      aria-labelledby="checkout-offer-title"
      className={`${PANEL_LAYOUT} ${GRAIN} min-h-[68.8vh] isolate [contain:layout] supports-[height:1svh]:min-h-[68.8svh]`}
    >
      {isOpen && <FloatingTips layer="z-1" />}
      {isOpen && (
        <Suspense fallback={null}>
          <CheckoutModel
            model="dumbbell"
            className="pointer-events-none absolute inset-y-0 left-1/2 z-0 w-full max-w-240 -translate-x-1/2 text-accent opacity-70 lg:left-[44%]"
          />
        </Suspense>
      )}
      <Frame entrance="css" />
      <div className={`${ENVELOPE} relative z-2 flex flex-1 flex-col justify-center gap-4`}>
        <Thread />
        <h3
          id="checkout-offer-title"
          className="font-secondary text-display-xxl leading-none text-balance uppercase [--text-display-xxl:clamp(3rem,11vw,11rem)]"
        >
          GARANTA SEU ACESSO
        </h3>
        <Thread />
      </div>
      <div className={`${ENVELOPE} relative z-2`}>
        <button
          type="button"
          onClick={onGoToPayment}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-secondary text-label text-bone uppercase hover:text-silver"
        >
          Ir para o pagamento <span aria-hidden="true">↓</span>
        </button>
      </div>
    </section>
  );
}
