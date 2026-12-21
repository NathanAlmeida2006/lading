/* Roteiro original do Treino A (Lithium, 2c1fcde), executado sobre a ficha local. */
const OPEN_EXERCISE = '.log-exercise[data-aberto="true"]';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function watchVisibility() {
  let isVisible = false;
  let wake;
  const observer = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    if (isVisible) wake?.();
  });
  observer.observe(document.documentElement);

  return () =>
    isVisible
      ? Promise.resolve()
      : new Promise((resolve) => {
          wake = resolve;
        });
}

async function find(selector) {
  for (let attempt = 0; attempt < 300; attempt += 1) {
    const target = document.querySelector(selector);
    if (target) return target;
    await wait(100);
  }
  throw new Error(`workout_preview_target_missing: ${selector}`);
}

async function bringIntoView(target) {
  const { top, bottom } = target.getBoundingClientRect();
  if (top > 64 && bottom < window.innerHeight - 24) return;
  window.scrollTo({
    top: window.scrollY + (top + bottom) / 2 - window.innerHeight * 0.6,
    behavior: "smooth",
  });
  let previous = Infinity;
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const position = target.getBoundingClientRect().top;
    if (Math.abs(previous - position) <= 1) break;
    previous = position;
    await wait(120);
  }
}

// Atualiza a rota da ficha sem abrir outro documento ou alterar o histórico do visitante.
function follow(link) {
  const oldURL = window.location.href;
  window.history.replaceState(window.history.state, "", link.hash);
  window.dispatchEvent(
    new HashChangeEvent("hashchange", { oldURL, newURL: window.location.href }),
  );
}

function followAndReset(link) {
  follow(link);
  window.dispatchEvent(new Event("lithium-preview-reset"));
}

async function play() {
  const untilVisible = watchVisibility();
  await find(`${OPEN_EXERCISE} .log-confirm`);
  const finger = document.createElement("div");
  finger.className = "autopilot-finger";
  document.body.append(finger);
  window.parent.postMessage(
    "lithium-workout-preview-ready",
    window.location.origin,
  );

  async function tap(
    selector,
    { times = 1, press = (target) => target.click() } = {},
  ) {
    await untilVisible();
    const target = await find(selector);
    await bringIntoView(target);
    const { left, top, width, height } = target.getBoundingClientRect();
    finger.style.translate = `${left + width / 2}px ${top + height / 2}px`;
    await wait(650);
    for (let count = 0; count < times; count += 1) {
      finger.dataset.pressed = "";
      target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      press(target);
      await wait(90);
      delete finger.dataset.pressed;
      await wait(70);
    }
  }

  async function logExercise(loadKg) {
    await tap(`${OPEN_EXERCISE} [aria-label="Aumentar carga (kg)"]`, {
      times: loadKg,
    });
    await wait(500);
    await tap(`${OPEN_EXERCISE} .log-confirm`);
    await wait(400);
    await bringIntoView(await find(`${OPEN_EXERCISE} .log-rest`));
    await wait(2400);
    await tap(`${OPEN_EXERCISE} .log-confirm`);
    await wait(1600);
  }

  for (;;) {
    await wait(1200);
    await logExercise(12);
    await logExercise(8);
    await tap(".log-close");
    await wait(1800);
    await tap(".log-end a", { press: followAndReset });
    await wait(1800);
    await tap('main a.button.primary[href="#/anotar/treino"]', {
      press: follow,
    });
  }
}

function start(event) {
  if (event.source !== window.parent || event.origin !== window.location.origin)
    return;
  if (event.data !== "lithium-workout-preview-init") return;
  window.removeEventListener("message", start);
  play().catch((error) => {
    window.parent.postMessage(
      "lithium-workout-preview-stopped",
      window.location.origin,
    );
    console.error("workout_preview_stopped", error);
  });
}

if (window.parent !== window) window.addEventListener("message", start);
