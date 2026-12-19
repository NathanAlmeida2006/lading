// E2E headless sobre o dist: nenhum tráfego real (DNS bloqueado, toda requisição interceptada), sem captura de tela.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { chromium } from "playwright-core";

const ORIGIN = "https://lithium.app.br";
const DEMO = "https://demo.lithium.app.br/";
const ROOT = new URL("../../", import.meta.url);
const local = (path) => readFile(new URL(path, ROOT));
const TYPES = { js: "text/javascript", css: "text/css", woff2: "font/woff2" };
const HOSTS =
  /^(lithium\.app\.br|([a-z0-9-]+\.)?clarity\.ms|connect\.facebook\.net|www\.facebook\.com|c\.bing\.com|pay\.hotmart\.com|demo\.lithium\.app\.br)$/;
const CHECKOUT = '#oferta a[data-posicao="oferta"]';
const ROLL = "#inicio .painel__rodape a";
let browser;
let headers;

before(async () => {
  const block = (await local("dist/_headers")).toString().split("\n\n")[0].split("\n").slice(1);
  headers = Object.fromEntries(
    block.map((line) => {
      const at = line.indexOf(":");
      return [line.slice(0, at).trim().toLowerCase(), line.slice(at + 1).trim()];
    }),
  );
  assert.ok(headers["content-security-policy"]);
  browser = await chromium.launch({
    headless: true,
    executablePath:
      process.env.CHROMIUM_EXECUTABLE_PATH ??
      `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`,
    args: ["--host-resolver-rules=MAP * ~NOTFOUND"],
  });
});
after(() => browser?.close());

/** Abre um visitante isolado; `consent` é a resposta salva, `holdSdk` deixa a fila do Clarity na página. */
async function visit(t, options = {}) {
  const {
    consent,
    holdSdk,
    holdCollect,
    hidden,
    silentDemo,
    viewport = { width: 390, height: 844 },
    reducedMotion = "reduce",
  } = options;
  const context = await browser.newContext({
    viewport,
    reducedMotion,
    serviceWorkers: "block",
  });
  t.after(() => context.close());
  context.setDefaultTimeout(10_000);
  const state = { payloads: [], cookies: [], foreign: [], requests: [], waiters: new Set() };
  const notify = () => state.waiters.forEach((check) => check());
  /** Espera por evento (sem polling): reavalia a cada coleta ou escrita de cookie. */
  state.until = (predicate, what) =>
    new Promise((resolve, reject) => {
      const check = () => {
        if (!predicate()) return;
        clearTimeout(timer);
        state.waiters.delete(check);
        resolve();
      };
      const timer = setTimeout(() => {
        state.waiters.delete(check);
        reject(new Error(`timeout: ${what}`));
      }, 10_000);
      state.waiters.add(check);
      check();
    });

  await context.exposeFunction("__cookieWrite", (value) => {
    if (/^_cl(ck|sk)=/.test(value)) state.cookies.push(value.split("=")[0]);
    notify();
  });
  await context.addInitScript(
    ({ saved, startsHidden }) => {
      // A coleta final usa sendBeacon síncrono. Guardamos o corpo real antes que
      // o navegador possa destruir o contexto e descartar a interceptação.
      window.__beacons = [];
      navigator.sendBeacon = (url, data) => {
        if (!/^https:\/\/[a-z0-9-]+\.clarity\.ms\/collect/.test(url)) return false;
        window.__beacons.push(data);
        return true;
      };
      const cookie = Object.getOwnPropertyDescriptor(Document.prototype, "cookie");
      Object.defineProperty(Document.prototype, "cookie", {
        configurable: true,
        get: cookie.get,
        set(value) {
          window.__cookieWrite(String(value));
          cookie.set.call(this, value);
        },
      });
      if (saved !== null && location.host === "lithium.app.br")
        localStorage.setItem("fluor:consent", saved);
      if (!startsHidden) return;
      window.__visibility = "hidden";
      Object.defineProperty(Document.prototype, "visibilityState", {
        configurable: true,
        get: () => window.__visibility,
      });
      Object.defineProperty(Document.prototype, "hidden", {
        configurable: true,
        get: () => window.__visibility === "hidden",
      });
    },
    { saved: consent === undefined ? null : String(consent), startsHidden: Boolean(hidden) },
  );

  function collect(route) {
    const body = route.request().postDataBuffer();
    if (body) {
      const raw = body[0] === 0x1f && body[1] === 0x8b ? gunzipSync(body) : body;
      state.payloads.push(JSON.parse(raw.toString()));
      notify();
    }
    if (holdCollect) return;
    return route.fulfill({
      status: 204,
      headers: {
        "access-control-allow-origin": ORIGIN,
        "access-control-allow-credentials": "true",
      },
    });
  }

  function serveProvider(route, url) {
    const script = async (path) =>
      route.fulfill({ contentType: TYPES.js, body: await local(path) });
    if (url.hostname === "www.clarity.ms" && url.pathname.startsWith("/tag/")) {
      if (holdSdk) return;
      return script("node_modules/.cache/clarity/tag.js");
    }
    if (url.hostname === "scripts.clarity.ms")
      return script("node_modules/.cache/clarity/clarity.js");
    if (url.hostname === "connect.facebook.net")
      return route.fulfill({ contentType: TYPES.js, body: "" });
    if (url.hostname === "pay.hotmart.com" && holdCollect) return route.fulfill({ status: 204 });
    if (url.hostname === "pay.hotmart.com")
      return route.fulfill({ contentType: "text/html", body: "<title>checkout</title>" });
    // Um substituto da demo: responde à landing como ela, e é alto para poder prender a rolagem se receber a roda.
    if (url.href.startsWith(DEMO))
      return route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: `<button style="height:3000px">Série 1 de 2 feita</button><script>
          addEventListener("message", ({ data, origin }) => {
            if (data !== "lithium-demo-init" || ${Boolean(silentDemo)}) return;
            parent.postMessage("lithium-demo-ready", origin);
          });
        </script>`,
      });
    return route.abort();
  }

  async function serveLanding(route, url) {
    if (url.pathname === "/")
      return route.fulfill({
        headers,
        contentType: "text/html; charset=utf-8",
        body: await local("dist/index.html"),
      });
    const asset = /^\/(assets|fonts)\/[\w.-]+\.(js|css|woff2)$/.exec(url.pathname);
    if (!asset) return route.abort();
    return route.fulfill({
      headers: { "x-content-type-options": "nosniff" },
      contentType: TYPES[asset[2]],
      body: await local(`dist${url.pathname}`),
    });
  }

  await context.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    state.requests.push(url);
    if (!HOSTS.test(url.hostname)) {
      state.foreign.push(url.hostname);
      return route.abort();
    }
    if (url.hostname.endsWith("clarity.ms") && url.pathname.endsWith("/collect")) {
      return collect(route);
    }
    if (request.resourceType() === "image") return route.abort();
    return url.hostname === "lithium.app.br" ? serveLanding(route, url) : serveProvider(route, url);
  });

  const page = await context.newPage();
  page.screenshot = () => assert.fail("screenshots are forbidden");
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${ORIGIN}/${options.query ?? ""}`, { waitUntil: "domcontentloaded" });
  await page.locator("html.pronto").waitFor({ state: "attached" });
  return { context, page, state, errors };
}

/** Todos os arrays do payload, para achar eventos e tags sem depender dos códigos internos do SDK. */
function arrays(value, found = []) {
  if (Array.isArray(value)) found.push(value);
  if (value && typeof value === "object") Object.values(value).forEach((v) => arrays(v, found));
  return found;
}
const hasEvent = (state, name) => arrays(state.payloads).some((a) => a.includes(name));
const hasTag = (state, key, value) =>
  arrays(state.payloads).some(
    (a) => a.includes(key) && a.some((x) => x === value || (Array.isArray(x) && x.includes(value))),
  );
const sessions = (state) => [...new Set(state.payloads.map((p) => p.e?.[6]))];
function assertOneSession(state) {
  const ids = sessions(state);
  assert.equal(ids.length, 1, `distinct session ids: ${ids.length}`);
  assert.ok(typeof ids[0] === "string" && ids[0].length > 0, "empty session id");
}

async function activity(page) {
  await page.mouse.move(40, 60);
  await page.mouse.move(120, 180);
  await page.mouse.wheel(0, 200);
}
/** Aciona o encerramento do SDK real sem perder o corpo durante a troca de documento. */
async function leave({ page, state }) {
  await frames(page);
  const final = await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pagehide"));
    return window.__beacons;
  });
  assert.ok(final.length > 0, "missing final Clarity beacon");
  for (const body of final) state.payloads.push(JSON.parse(body));
}
const started = (state) => state.until(() => state.payloads.length > 0, "first Clarity upload");
const banner = (page) => page.locator('aside[aria-label="Aviso de cookies"]');

for (const [name, consent] of [
  ["first visit", undefined],
  ["saved refusal", false],
  ["saved grant", true],
]) {
  test(`${name}: one session, campaign tags, cookies only with consent`, async (t) => {
    const v = await visit(t, { consent, query: "?utm_content=ad7" });
    await started(v.state);
    await activity(v.page);
    if (consent === true) await v.state.until(() => v.state.cookies.length > 0, "cookie write");
    await leave(v);
    await v.state.until(() => hasTag(v.state, "criativo", "ad7"), "criativo tag");
    await v.state.until(() => hasTag(v.state, "vis", "visible"), "vis tag");
    assertOneSession(v.state);
    if (consent !== true) assert.deepEqual(v.state.cookies, []);
    assert.deepEqual(v.state.foreign, []);
    assert.deepEqual(v.errors, []);
  });
}

test("hidden then visible: one session, vis=hidden, fold counted once visible, no cookies", async (t) => {
  const v = await visit(t, { hidden: true });
  await started(v.state);
  await v.page.evaluate(() => {
    window.__visibility = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await activity(v.page);
  await leave(v);
  await v.state.until(() => hasEvent(v.state, "viu_dobra"), "viu_dobra");
  assert.ok(hasTag(v.state, "vis", "hidden"));
  assertOneSession(v.state);
  assert.deepEqual(v.state.cookies, []);
});

test("accepting on the banner: no cookie write before, analytics cookie after", async (t) => {
  const v = await visit(t);
  await started(v.state);
  await activity(v.page);
  await banner(v.page).waitFor();
  assert.deepEqual(v.state.cookies, []);
  await v.page.getByRole("button", { name: "Aceitar" }).click();
  await banner(v.page).waitFor({ state: "hidden" });
  await activity(v.page);
  await v.state.until(() => v.state.cookies.length > 0, "cookie write after accept");
  assert.equal(await v.page.evaluate(() => localStorage.getItem("fluor:consent")), "true");
});

test("refusing on the banner: never writes a Clarity cookie, keeps measuring", async (t) => {
  const v = await visit(t);
  await started(v.state);
  await banner(v.page).waitFor();
  await v.page.getByRole("button", { name: "Recusar" }).click();
  await banner(v.page).waitFor({ state: "hidden" });
  await activity(v.page);
  await leave(v);
  assert.deepEqual(v.state.cookies, []);
  assert.equal(
    v.state.requests.some((u) => /facebook/.test(u.hostname)),
    false,
  );
});

test("checkout: navigates without waiting for analytics, keeps campaign, reports the click", async (t) => {
  const query = {
    utm_source: "ig",
    utm_medium: "cpc",
    utm_campaign: "c1",
    utm_content: "ad7",
    src: "s1",
    sck: "k1",
  };
  const v = await visit(t, {
    consent: false,
    holdCollect: true,
    query: `?${new URLSearchParams(query)}`,
  });
  await started(v.state);
  assert.equal(new URL(v.page.url()).pathname, "/");
  const navigation = v.page.waitForRequest((r) => r.url().startsWith("https://pay.hotmart.com/"), {
    timeout: 2000,
  });
  await v.page.locator(CHECKOUT).click({ noWaitAfter: true });
  const url = new URL((await navigation).url());
  for (const [key, value] of Object.entries(query))
    assert.equal(url.searchParams.get(key), value, key);
  assert.equal(url.pathname, "/Y108171272A");
  assert.equal(url.searchParams.get("checkoutMode"), "10");
  await leave(v);
  assert.ok(hasEvent(v.state, "clicou_checkout"));
  assert.ok(hasTag(v.state, "posicao_cta", "oferta"));
  assertOneSession(v.state);
  assert.deepEqual(v.state.cookies, []);
  assert.deepEqual(v.state.foreign, []);
});

// Observa a fila nativa do stub enquanto o teste segura a tag. Não usa eval nem altera a CSP.
const queued = (page, name) =>
  page.evaluate((expected) => {
    const queue = window.clarity.q;
    const matches = (item) => item[0] === "event" && item[1] === expected;
    if (queue.some(matches)) return;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Missing event " + expected)), 5000);
      queue.push = function (...items) {
        const count = Array.prototype.push.apply(this, items);
        if (items.some(matches)) {
          delete queue.push;
          clearTimeout(timer);
          resolve();
        }
        return count;
      };
    });
  }, name);
const events = (page) =>
  page.evaluate(() =>
    [...window.clarity.q].filter((a) => a[0] === "event").map((a) => String(a[1])),
  );
const frames = (page) =>
  page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
  );
const scrollTo = (page, selector, block = "start") =>
  page.locator(selector).evaluate((node, at) => {
    node.scrollIntoView({ block: at, behavior: "instant" });
  }, block);

test("SDK pending: checkout opens in another tab and the call stays queued", async (t) => {
  const v = await visit(t, { consent: false, holdSdk: true });
  await queued(v.page, "viu_dobra");
  const popup = v.context.waitForEvent("page");
  await v.page.locator(CHECKOUT).click({ noWaitAfter: true });
  await (await popup).waitForURL(/^https:\/\/pay\.hotmart\.com\//);
  await queued(v.page, "clicou_checkout");
  assert.equal(new URL(v.page.url()).host, "lithium.app.br");
  assert.equal(await v.page.locator(CHECKOUT).getAttribute("target"), null);
});

test("funnel: each step is queued, offer reach is separate from price view", async (t) => {
  const v = await visit(t, { consent: false, holdSdk: true });
  const { page } = v;
  await queued(page, "viu_dobra");
  assert.equal(
    v.state.requests.some((url) =>
      /\/assets\/(?:Stage|choreographies)-|\/images\/app-/.test(url.pathname),
    ),
    false,
  );
  await page.locator(ROLL).click();
  await queued(page, "clicou_rolar");
  for (const id of ["app", "demo", "video", "espelho"]) {
    await scrollTo(page, `#${id}`);
    await queued(page, `viu_${id}`);
  }
  await page.locator("#oferta").evaluate((node) => {
    window.scrollBy({
      top: node.getBoundingClientRect().top - innerHeight * 0.48,
      behavior: "instant",
    });
  });
  await queued(page, "viu_oferta");
  await frames(page);
  assert.equal((await events(page)).includes("viu_preco"), false, "price counted off screen");
  await scrollTo(page, ".pilha__oferta [data-price]", "center");
  await queued(page, "viu_preco");
  await scrollTo(page, "#objecoes");
  await page
    .locator("#objecoes button[aria-expanded]")
    .first()
    .evaluate((button) => button.click());
  await queued(page, "abriu_faq");
  assert.equal((await events(page)).includes("iniciou_video"), false);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await scrollTo(page, '#video > div[aria-hidden="true"]', "center");
  await queued(page, "iniciou_video");
  assert.equal(await page.locator("#video button").count(), 0);
  assert.ok(v.state.requests.every((url) => !url.pathname.startsWith("/audio/")));
  const all = await events(page);
  assert.equal(all.filter((n) => n === "viu_preco").length, 1);
  assert.equal(all.filter((n) => n === "viu_oferta").length, 1);
  assert.deepEqual(v.state.cookies, []);
  assert.deepEqual(v.state.foreign, []);
  assert.deepEqual(v.errors, []);
});

test("demo invite: the button opens the demo in another tab, with the campaign, and is counted", async (t) => {
  const query = { utm_source: "ig", utm_content: "ad7", fbclid: "f1" };
  const v = await visit(t, {
    consent: false,
    holdSdk: true,
    query: `?${new URLSearchParams(query)}`,
  });
  const invite = v.page.locator("#demo");
  await invite.getByRole("heading", { level: 2, name: "Agora é a sua vez" }).waitFor();
  const popup = v.context.waitForEvent("page");
  await invite.getByRole("link", { name: "Testar a demo grátis" }).click();
  const tab = await popup;
  await tab.waitForURL(`${DEMO}**`);
  const demo = new URL(tab.url());
  assert.equal(demo.origin + demo.pathname, DEMO);
  assert.deepEqual(Object.fromEntries(demo.searchParams), query);
  await queued(v.page, "clicou_demo");
  assert.equal(new URL(v.page.url()).host, "lithium.app.br");
});

/** Abre a seção do app e espera o quadro da demo carregar o documento. */
async function openDemo(v) {
  await scrollTo(v.page, "#app");
  const demo = v.page.locator("#app iframe");
  await demo.waitFor({ state: "attached" });
  await (await (await demo.elementHandle()).contentFrame()).waitForLoadState();
  await frames(v.page);
  return demo;
}

const MOVING = { consent: false, holdSdk: true, reducedMotion: "no-preference" };
const isDemoRequested = (v) => v.state.requests.some((u) => u.hostname === "demo.lithium.app.br");

test("demo: loads only when #app is reached, on the workout log", async (t) => {
  const v = await visit(t, { ...MOVING, viewport: { width: 390, height: 240 } });
  assert.equal(await v.page.locator("#app iframe").count(), 0);
  assert.equal(isDemoRequested(v), false);
  const demo = await openDemo(v);
  assert.equal(await demo.getAttribute("src"), `${DEMO}#/anotar/treino`);
});

test("demo: silent frame stays invisible over the poster; foreign messages are ignored", async (t) => {
  const v = await visit(t, { ...MOVING, silentDemo: true });
  const demo = await openDemo(v);
  // Uma mensagem da própria landing (origem e fonte erradas) não pode liberar o quadro.
  await v.page.evaluate(() => postMessage("lithium-demo-ready", "*"));
  await frames(v.page);
  assert.equal(await demo.isVisible(), false, "iframe visible without an answer");
  assert.equal(await v.page.locator('#app img[src="/images/app-treino.webp"]').count(), 1);
});

test("demo: the wheel over the phone scrolls the landing, and nothing in it takes a click or focus", async (t) => {
  const v = await visit(t, MOVING);
  const demo = await openDemo(v);
  await demo.waitFor({ state: "visible" });
  await scrollTo(v.page, "#app iframe", "center");
  const box = await demo.boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const hit = await v.page.evaluate((at) => document.elementFromPoint(...at).tagName, [x, y]);
  assert.notEqual(hit, "IFRAME");
  const before = await v.page.evaluate(() => scrollY);
  // Espera por evento de rolagem (a CSP da página proíbe waitForFunction); sem rolagem, rejeita em 5 s.
  const scrolled = v.page.evaluate(
    (from) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("landing did not scroll")), 5000);
        addEventListener("scroll", function check() {
          if (scrollY <= from + 50) return;
          clearTimeout(timer);
          removeEventListener("scroll", check);
          resolve();
        });
      }),
    before,
  );
  await v.page.mouse.move(x, y);
  await v.page.mouse.wheel(0, 300);
  await scrolled;
  await demo.evaluate((node) => node.focus());
  assert.notEqual(await v.page.evaluate(() => document.activeElement.tagName), "IFRAME");
});

test("demo: reduced motion and the pause button keep the still poster", async (t) => {
  const reduced = await visit(t, { ...MOVING, reducedMotion: "reduce" });
  await scrollTo(reduced.page, "#app");
  await reduced.page.locator('#app img[src="/images/app-treino.webp"]').waitFor({
    state: "attached",
  });
  assert.equal(isDemoRequested(reduced), false);

  const v = await visit(t, MOVING);
  const demo = await openDemo(v);
  const pause = (name) => v.page.getByRole("button", { name }).evaluate((node) => node.click());
  await pause("Pausar animações");
  await demo.waitFor({ state: "detached" });
  await pause("Retomar animações");
  await demo.waitFor({ state: "visible" });
});

for (const width of [320, 390, 1440]) {
  test(`demo: iframe is 390px wide, scaled to the phone screen at ${width}px`, async (t) => {
    const v = await visit(t, { ...MOVING, viewport: { width, height: 844 } });
    const demo = await openDemo(v);
    await demo.waitFor({ state: "visible" });
    const m = await v.page.evaluate(() => {
      const node = document.querySelector("#app iframe");
      const frame = node.getBoundingClientRect();
      const screen = node.parentElement.getBoundingClientRect();
      const phone = node.closest('[role="img"]').getBoundingClientRect();
      // Os trilhos das pontas, o primeiro e o último da camada de fundo.
      const rails = document.querySelector('#app > [aria-hidden="true"] > div').children;
      return {
        railGaps: [
          phone.left - rails[0].getBoundingClientRect().right,
          rails[rails.length - 1].getBoundingClientRect().left - phone.right,
        ],
        css: node.offsetWidth,
        frame: [frame.width, frame.height],
        screen: [screen.width, screen.height],
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    assert.equal(m.css, 390);
    assert.ok(Math.min(...m.railGaps) >= 20, `rail too close: ${JSON.stringify(m)}`);
    assert.ok(Math.abs(m.frame[0] - m.screen[0]) <= 1, JSON.stringify(m));
    assert.ok(Math.abs(m.frame[1] - m.screen[1]) <= 1, JSON.stringify(m));
    assert.ok(m.overflow <= 0, `horizontal scroll: ${JSON.stringify(m)}`);
  });
}

/** Caixa, acerto no centro e sobreposição com o aviso, medidos no DOM. */
const measure = (page, selector) =>
  page.locator(selector).evaluate((node) => {
    const box = node.getBoundingClientRect();
    const bar = document
      .querySelector('aside[aria-label="Aviso de cookies"]')
      .getBoundingClientRect();
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    const overlapX = Math.max(0, Math.min(box.right, bar.right) - Math.max(box.left, bar.left));
    const overlapY = Math.max(0, Math.min(box.bottom, bar.bottom) - Math.max(box.top, bar.top));
    return {
      isHit: node.contains(hit),
      width: box.width,
      height: box.height,
      overlap: overlapX * overlapY,
    };
  });

for (const size of [
  "320x480",
  "320x568",
  "360x640",
  "360x740",
  "375x667",
  "390x844",
  "412x732",
  "412x915",
  "1366x768",
]) {
  test(`banner leaves the fold actions reachable at ${size}`, async (t) => {
    const [width, height] = size.split("x").map(Number);
    const { page } = await visit(t, { holdSdk: true, viewport: { width, height } });
    await banner(page).waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await frames(page);
    const roll = page.locator(ROLL);
    assert.equal(await roll.isVisible(), height > 620, "scroll link visibility");
    assert.equal(await page.getByRole("link", { name: "Conhecer o Lithium" }).count(), 0);
    if (height > 620) {
      const m = await measure(page, ROLL);
      const detail = JSON.stringify(m);
      assert.ok(m.isHit, `center not hit: ${detail}`);
      assert.ok(m.width >= 44 && m.height >= 44, `target under 44px: ${detail}`);
      assert.equal(m.overlap, 0, `overlaps banner: ${detail}`);
    }
  });
}
