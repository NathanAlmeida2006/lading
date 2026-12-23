/* Roteiros da landing, executados sobre as telas originais da demo local. */
const OPEN_EXERCISE = '.log-exercise[data-aberto="true"]';
const TRACK_ROUTES = ["#/trilha/hipertrofia", "#/trilha/dieta", "#/trilha/sono"];
const isTrackPreview = TRACK_ROUTES.includes(window.location.hash);
if (isTrackPreview) document.documentElement.dataset.preview = "tracks";
let started = false;
let resume;
let paused;

async function wait(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
  if (paused) await paused;
}

function watchVisibility() {
  let isVisible = false;
  let wake;
  const observer = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    if (isVisible) {
      wake?.();
      wake = undefined;
    }
  });
  observer.observe(document.documentElement);

  return async () => {
    if (!isVisible) {
      await new Promise((resolve) => {
        wake = resolve;
      });
    }
    if (paused) await paused;
  };
}

async function find(selector) {
  for (let attempt = 0; attempt < 300; attempt += 1) {
    const target = document.querySelector(selector);
    if (target) return target;
    await wait(100);
  }
  throw new Error(`app_preview_target_missing: ${selector}`);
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

async function playWorkout() {
  const untilVisible = watchVisibility();
  await find(`${OPEN_EXERCISE} .log-confirm`);
  const finger = document.createElement("div");
  finger.className = "autopilot-finger";
  document.body.append(finger);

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

async function playTracks() {
  const untilVisible = watchVisibility();
  const finger = document.createElement("div");
  finger.className = "autopilot-finger";
  finger.hidden = true;
  document.body.append(finger);

  for (;;) {
    for (const route of TRACK_ROUTES) {
      await untilVisible();
      if (window.location.hash !== route) {
        // Só a aba do protocolo recebe o toque; os cartões de leitura ficam no mapa.
        const tab = await find(`.tabs-pillars a[href="${route}"]`);
        await bringIntoView(tab);
        const { left, top, width, height } = tab.getBoundingClientRect();
        finger.style.translate = `${left + width / 2}px ${top + height / 2}px`;
        finger.hidden = false;
        await wait(420);
        await untilVisible();
        finger.dataset.pressed = "";
        follow(tab);
        await wait(160);
        delete finger.dataset.pressed;
        finger.hidden = true;
      }

      const map = await find(`main[data-route="${route.slice(2)}"] .roadmap`);
      await wait(900);
      const topInset = (document.querySelector(".bar-top")?.offsetHeight ?? 0) + 12;
      const bottomInset = (document.querySelector(".navigation-side")?.offsetHeight ?? 0) + 12;
      const visibleHeight = Math.max(1, window.innerHeight - topInset - bottomInset);
      const { top, bottom } = map.getBoundingClientRect();
      const start = Math.max(0, window.scrollY + top - topInset);
      const end = Math.max(start, window.scrollY + bottom - topInset - visibleHeight);
      const steps = Math.ceil((end - start) / Math.max(120, visibleHeight * 0.7));
      for (let step = 0; step <= steps; step += 1) {
        await untilVisible();
        const position = start + ((end - start) * step) / Math.max(1, steps);
        window.scrollTo({ top: position, behavior: "smooth" });
        await wait(850);
      }
    }
  }
}

function start(event) {
  if (event.source !== window.parent || event.origin !== window.location.origin)
    return;
  if (event.data === "lithium-workout-preview-pause") {
    document.documentElement.toggleAttribute("data-paused", true);
    paused ??= new Promise((resolve) => {
      resume = resolve;
    });
    return;
  }
  if (event.data !== "lithium-workout-preview-init") return;
  document.documentElement.removeAttribute("data-paused");
  resume?.();
  resume = undefined;
  paused = undefined;
  if (started || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  started = true;
  const playback = isTrackPreview ? playTracks() : playWorkout();
  playback.catch((error) => console.error("app_preview_stopped", error));
}

if (window.parent !== window) window.addEventListener("message", start);
