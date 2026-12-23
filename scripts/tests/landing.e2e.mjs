// E2E headless sobre o dist: nenhum tráfego real (DNS bloqueado, toda requisição interceptada), sem captura de tela.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { chromium } from "playwright-core";

const ORIGIN = "https://lithium.app.br";
const DEMO = "https://demo.lithium.app.br/";
const HOTMART_SDK = "https://checkout.hotmart.com/lib/hotmart-checkout-elements.js";
const CHECKOUT_MODEL = "/models-3d/dumbbell-low-poly.glb";
const ROOT = new URL("../../", import.meta.url);
const local = (path) => readFile(new URL(path, ROOT));
const TYPES = { js: "text/javascript", css: "text/css", woff2: "font/woff2" };
const HOSTS =
  /^(lithium\.app\.br|([a-z0-9-]+\.)?clarity\.ms|connect\.facebook\.net|www\.facebook\.com|c\.bing\.com|(?:checkout|pay)\.hotmart\.com|demo\.lithium\.app\.br)$/;
const CHECKOUT = '#oferta a[data-posicao="oferta"]';
const ROLL = "#inicio .painel__rodape a";
let browser;
let headers;
let previewHeaders;

const CHECKOUT_STUB = `
  window.checkoutElements = {
    init(mode, options) {
      if (mode !== 'inlineCheckout') throw new Error('Unexpected checkout mode');
      return {
        mount(target) {
          const url = new URL('https://pay.hotmart.com/elements');
          for (const [key, value] of Object.entries({
            off: options.offer,
            checkoutMode: '2',
            ...options.prefilledInfo,
            ...options.visibilityOptions
          })) url.searchParams.append(key, value);
          const frame = document.createElement('iframe');
          frame.addEventListener('load', () => {
            options.onLoad();
            frame.dataset.checkoutLoaded = '';
          }, { once: true });
          frame.src = url.href;
          target.append(frame);
        }
      };
    }
  };
`;

before(async () => {
  const blocks = (await local("dist/_headers")).toString().trim().split("\n\n");
  const parse = (pattern) =>
    Object.fromEntries(
      blocks
        .find((block) => block.startsWith(pattern + "\n"))
        .split("\n")
        .slice(1)
        .filter((line) => !line.trimStart().startsWith("!"))
        .map((line) => {
          const at = line.indexOf(":");
          return [line.slice(0, at).trim().toLowerCase(), line.slice(at + 1).trim()];
        }),
    );
  headers = parse("/*");
  previewHeaders = { ...headers, ...parse("/workout-preview/*") };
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
    failCheckout,
    hidden,
    viewport = { width: 390, height: 844 },
    reducedMotion = "reduce",
  } = options;
  const context = await browser.newContext({
    viewport,
    reducedMotion,
    serviceWorkers: "block",
    hasTouch: options.hasTouch ?? false,
  });
  t.after(() => context.close());
  context.setDefaultTimeout(10_000);
  const state = { payloads: [], cookies: [], foreign: [], requests: [], waiters: new Set() };
  state.mainAssets = [];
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
    if (url.href === HOTMART_SDK) {
      if (failCheckout) return route.abort();
      return route.fulfill({ contentType: TYPES.js, body: CHECKOUT_STUB });
    }
    if (url.hostname === "pay.hotmart.com" && url.pathname === "/elements")
      return route.fulfill({ contentType: "text/html", body: "<title>checkout Elements</title>" });
    if (url.hostname === "pay.hotmart.com" && holdCollect) return route.fulfill({ status: 204 });
    if (url.hostname === "pay.hotmart.com")
      return route.fulfill({ contentType: "text/html", body: "<title>checkout</title>" });
    if (url.href.startsWith(DEMO))
      return route.fulfill({ contentType: "text/html", body: "<title>Demo do Lithium</title>" });
    return route.abort();
  }

  async function serveLanding(route, url) {
    if (url.pathname === "/")
      return route.fulfill({
        headers,
        contentType: "text/html; charset=utf-8",
        body: await local("dist/index.html"),
      });
    if (url.pathname === "/workout-preview/index.html")
      return route.fulfill({
        headers: previewHeaders,
        contentType: "text/html; charset=utf-8",
        body: await local("dist/workout-preview/index.html"),
      });
    if (url.pathname === CHECKOUT_MODEL)
      return route.fulfill({
        contentType: "model/gltf-binary",
        body: await local(`dist${CHECKOUT_MODEL}`),
      });
    const asset = /^\/(assets|fonts|workout-preview(?:\/assets)?)\/[\w.-]+\.(js|css|woff2)$/.exec(
      url.pathname,
    );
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
    // A ficha incorporada usa o mesmo GLB do checkout em um documento independente.
    if (url.origin === ORIGIN && request.frame() === page.mainFrame())
      state.mainAssets.push(url.pathname);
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

  if (options.init) await context.addInitScript(options.init);
  const page = await context.newPage();
  page.screenshot = () => assert.fail("screenshots are forbidden");
  const errors = [];
  page.on("console", msg=>{if(msg.text().includes("app_preview_stopped")) errors.push(msg.text())});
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

test("one click reveals the preloaded form below the offer and preserves attribution and focus", async (t) => {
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
    reducedMotion: "no-preference",
    query: `?${new URLSearchParams(query)}`,
  });
  await started(v.state);
  assert.ok(v.state.requests.every((request) => request.href !== HOTMART_SDK));
  assert.ok(!v.state.mainAssets.includes(CHECKOUT_MODEL));
  assert.equal(new URL(v.page.url()).pathname, "/");
  const navigation = v.page.waitForRequest((r) => r.url().startsWith("https://pay.hotmart.com/"), {
    timeout: 2000,
  });
  const model = v.page.waitForResponse(
    (response) => response.frame() === v.page.mainFrame() && response.url() === ORIGIN + CHECKOUT_MODEL,
  );
  await scrollTo(v.page, "#oferta");
  const iframe = v.page.locator("dialog iframe[data-checkout-loaded]");
  await iframe.waitFor({ state: "attached" });
  assert.equal(await iframe.isVisible(), false);
  assert.equal(await v.page.locator("dialog[open]").count(), 0);
  assert.ok((await model).ok());
  await iframe.evaluate((node) => {
    node.dataset.preloaded = "";
  });

  await v.page.locator(CHECKOUT).click({ noWaitAfter: true });
  const dialog = v.page.getByRole("dialog", { name: "Finalizar compra" });
  await dialog.locator("canvas").waitFor();
  assert.equal(v.state.mainAssets.filter((path) => path === CHECKOUT_MODEL).length, 1);
  const url = new URL((await navigation).url());
  for (const [key, value] of Object.entries(query))
    assert.equal(url.searchParams.get(key), value, key);
  assert.equal(url.pathname, "/elements");
  assert.equal(url.searchParams.get("checkoutMode"), "2");
  assert.equal(url.searchParams.get("off"), "bw0pz7t3");
  await dialog
    .locator('iframe[data-preloaded][title="Pagamento do Protocolo Lithium na Hotmart"]')
    .waitFor();
  assert.equal(await dialog.getAttribute("aria-describedby"), "checkout-provider");
  assert.equal(await dialog.getByText("Pagamento pela Hotmart", { exact: true }).count(), 1);
  await dialog.getByRole("timer", { name: "Tempo restante da promoção" }).waitFor();
  const close = dialog.getByRole("button", { name: "Fechar checkout" });
  const titleBox = await dialog.getByRole("heading", { name: "Finalizar compra" }).boundingBox();
  const closeBox = await close.boundingBox();
  assert.ok(Math.abs(titleBox.y + titleBox.height / 2 - closeBox.y - closeBox.height / 2) < 1);
  assert.equal(await dialog.getByText("Pausar animações", { exact: true }).count(), 0);
  assert.equal(await dialog.locator("img").count(), 0);
  assert.equal(await dialog.getByRole("link", { name: "Abrir na Hotmart" }).count(), 0);
  const banner = dialog.getByRole("region", { name: "GARANTA SEU ACESSO" });
  assert.equal(await banner.locator(".tip").count(), 10);
  assert.doesNotMatch(
    await banner.textContent(),
    /Protocolo|Organize seu treino|R\$ 79,99|à vista|Pagamento único|dias de garantia/,
  );
  assert.ok(
    await banner.evaluate((panel) => {
      const form = panel.closest("dialog").querySelector("iframe");
      return (
        panel.classList.contains("supports-[height:1svh]:min-h-[68.8svh]") &&
        Boolean(panel.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING)
      );
    }),
  );
  await dialog.getByRole("button", { name: "Ir para o pagamento" }).click();
  const payment = dialog.getByRole("region", { name: "Formulário de pagamento" });
  assert.ok(await payment.evaluate((node) => node === document.activeElement));
  const title = dialog.locator("#checkout-title");
  const provider = dialog.locator("#checkout-provider");
  await title.waitFor({ state: "hidden" });
  await provider.waitFor({ state: "hidden" });
  await dialog.getByRole("timer", { name: "Tempo restante da promoção" }).waitFor();
  await banner.evaluate((panel) => panel.parentElement.scrollTo({ top: 0, behavior: "instant" }));
  await title.waitFor({ state: "visible" });
  await provider.waitFor({ state: "visible" });
  await payment.evaluate(async (node) => {
    const scroller = node.parentElement;
    for (const goDown of [true, false, true, false, true]) {
      scroller.scrollTo({ top: goDown ? scroller.scrollHeight : 0, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  });
  await title.waitFor({ state: "hidden" });
  await provider.waitFor({ state: "hidden" });
  await dialog.getByRole("timer", { name: "Tempo restante da promoção" }).waitFor();
  await payment.evaluate((node) => node.parentElement.scrollTo({ top: 0, behavior: "instant" }));
  await title.waitFor({ state: "visible" });
  await provider.waitFor({ state: "visible" });
  assert.equal(new URL(v.page.url()).origin, ORIGIN);
  await close.click();
  await dialog.waitFor({ state: "hidden" });
  await v.page.locator(`${CHECKOUT}:focus`).waitFor();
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

test("an early purchase click keeps the modal closed until Hotmart is ready", async (t) => {
  const v = await visit(t, { consent: false });
  let releaseFrame;
  const holdFrame = new Promise((resolve) => {
    releaseFrame = resolve;
  });
  t.after(releaseFrame);
  await v.context.route("https://pay.hotmart.com/elements?**", async (route) => {
    await holdFrame;
    await route.fallback();
  });

  const preload = v.page.waitForRequest(
    (request) => request.frame() === v.page.mainFrame() && request.url() === ORIGIN + CHECKOUT_MODEL,
  );
  const button = v.page.locator(CHECKOUT);
  await button.click({ noWaitAfter: true });
  await v.page.locator(`${CHECKOUT}[aria-busy="true"]`).waitFor();
  assert.equal(await v.page.locator("dialog[open]").count(), 0);
  await preload;
  assert.equal(v.state.mainAssets.filter((path) => path === CHECKOUT_MODEL).length, 1);

  releaseFrame();
  const dialog = v.page.getByRole("dialog", { name: "Finalizar compra" });
  await dialog.locator("iframe[data-checkout-loaded]").waitFor();
  assert.equal(await button.getAttribute("aria-busy"), null);
});

test("a blocked SDK can retry from the purchase button and the click stays queued", async (t) => {
  const v = await visit(t, { consent: false, holdSdk: true, failCheckout: true });
  await queued(v.page, "viu_dobra");
  await v.page.locator(CHECKOUT).click({ noWaitAfter: true });
  const failure = v.page.getByText("Não foi possível preparar o pagamento.", { exact: false });
  await failure.waitFor();
  assert.equal(await v.page.locator("dialog[open]").count(), 0);
  const retry = v.page.waitForRequest(HOTMART_SDK);
  await v.page.locator(CHECKOUT).click({ noWaitAfter: true });
  await retry;
  await failure.waitFor();
  assert.equal(v.context.pages().length, 1);
  await queued(v.page, "clicou_checkout");
  assert.equal(new URL(v.page.url()).host, "lithium.app.br");
  assert.equal(await v.page.locator(CHECKOUT).getAttribute("target"), null);
});

test("funnel: each step is queued, offer reach is separate from price view", async (t) => {
  const v = await visit(t, { consent: false, holdSdk: true });
  const { page } = v;
  await queued(page, "viu_dobra");
  const preview = "/images/app-trilha.webp";
  assert.equal(await page.locator(`img[src="${preview}"]`).getAttribute("loading"), "lazy");
  assert.deepEqual(
    v.state.mainAssets.filter(
      (path) =>
        path !== preview && /\/assets\/(?:Stage|choreographies|Model3D)-|\/images\/app-|\.glb$/.test(path),
    ),
    [],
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

const MOVING = { consent: false, holdSdk: true, reducedMotion: "no-preference" };
const PHONE = '#app [role="img"]';
const FRAME = "#app iframe";
const PREVIEW = "/workout-preview/index.html#/anotar/treino";

async function openWorkout(page) {
  await scrollTo(page, PHONE, "center");
  const workout = page.frameLocator(FRAME);
  await workout.getByRole("heading", { name: "Treino A", exact: true }).waitFor();
  return workout;
}

test("the original workout cycle runs using only the landing origin", async (t) => {
  const v = await visit(t, { ...MOVING, query: "?utm_source=instagram&fbclid=test", init:()=>{
    window.audit=[];
    addEventListener("message",e=>{if(e.origin===location.origin && e.source===parent && typeof e.data==="string" && e.data.includes("lithium-workout-preview"))window.audit.push(e.data)});
    addEventListener("DOMContentLoaded",()=>{new IntersectionObserver(entries=>window.audit.push(entries.map(e=>[e.isIntersecting,e.intersectionRatio]))).observe(document.documentElement)});
    addEventListener("pointerdown",e=>window.audit.push(e.target.getAttribute("aria-label")));
    addEventListener("scroll",()=>window.audit.push([scrollY,Math.round(performance.now())]));
  }});
  const workout = await openWorkout(v.page);
  assert.equal(await v.page.locator(FRAME).getAttribute("src"), PREVIEW);
  await workout.getByRole("heading", { name: "Treino A", exact: true }).waitFor();
  await workout.getByText("1 série anotada de 12").waitFor().catch(async (error) => {
    throw new Error(JSON.stringify([v.errors,await workout.locator("body").evaluate(node=>[window.audit,node.querySelector(".log-exercise")?.dataset.aberto,node.querySelector(".log-exercise")?.innerText,node.querySelector(".autopilot-finger")?.style.cssText, document.querySelector(".log-exercise")?.querySelectorAll("button").length,Array.from(document.querySelector(".log-exercise")?.querySelectorAll("button")??[],b=>[b.getAttribute("aria-label"),b.disabled]),scrollY])]),{cause:error});
  });
  t.diagnostic(JSON.stringify(await workout.locator("body").evaluate(()=>window.audit)));
  await workout.getByText(/^Descanso · /).waitFor();
  await workout.getByText("4 séries anotadas de 12").waitFor({ timeout: 20000 });
  await workout.getByRole("heading", { name: "Treino registrado nesta visita." }).waitFor();
  await workout.getByRole("heading", { name: /Projeto\s*Lithium/ }).waitFor();
  await workout.getByRole("heading", { name: "Treino A", exact: true }).waitFor();
  await workout.getByText("1 série anotada de 12").waitFor();
  const embeddedRequests = v.state.requests.filter((url) =>
    url.pathname.startsWith("/workout-preview/"),
  );
  assert.ok(embeddedRequests.length > 1);
  assert.ok(embeddedRequests.every((url) => url.origin === ORIGIN));
  assert.equal(
    v.state.requests.some((url) => url.hostname === "demo.lithium.app.br"),
    false,
  );
  assert.deepEqual(v.errors, []);
});

test("the wheel over the workout animation scrolls the landing", async (t) => {
  const v = await visit(t, MOVING);
  await openWorkout(v.page);
  const frame = v.page.locator(FRAME);
  const box = await frame.boundingBox();
  const before = await v.page.evaluate(() => scrollY);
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
  await v.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await v.page.mouse.wheel(0, 300);
  await scrolled;
  await frame.evaluate((node) => node.focus());
  assert.notEqual(await v.page.evaluate(() => document.activeElement.tagName), "IFRAME");
});

test("reduced motion and the pause button show the actual workout without playback", async (t) => {
  const reduced = await visit(t, { ...MOVING, reducedMotion: "reduce" });
  const still = await openWorkout(reduced.page);
  await still.getByRole("heading", { name: "Treino A", exact: true }).waitFor();
  assert.equal(await still.locator(".autopilot-finger").count(), 0);

  const v = await visit(t, MOVING);
  let workout = await openWorkout(v.page);
  await workout.locator(".autopilot-finger").waitFor();
  const pause = (name) => v.page.getByRole("button", { name }).evaluate((node) => node.click());
  await pause("Pausar animações");
  workout = await openWorkout(v.page);
  await workout.getByRole("heading", { name: "Treino A", exact: true }).waitFor();
  assert.equal(await workout.locator(".autopilot-finger").count(), 0);
  await pause("Retomar animações");
  await workout.locator(".autopilot-finger").waitFor();
});

for (const width of [320, 390, 1440]) {
  test(`the original 390px screen fits the phone at ${width}px`, async (t) => {
    const v = await visit(t, { ...MOVING, viewport: { width, height: 844 } });
    await openWorkout(v.page);
    const m = await v.page.locator(FRAME).evaluate((node) => {
      const frame = node.getBoundingClientRect();
      const screen = node.parentElement.getBoundingClientRect();
      const phone = node.closest('[role="img"]').getBoundingClientRect();
      const rails = node.closest("section").querySelector('[aria-hidden="true"] > div').children;
      return {
        railGaps: [
          phone.left - rails[0].getBoundingClientRect().right,
          rails[rails.length - 1].getBoundingClientRect().left - phone.right,
        ],
        css: node.offsetWidth,
        widthDelta: frame.width - screen.width,
        heightDelta: frame.height - screen.height,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    assert.equal(m.css, 390);
    assert.ok(Math.min(...m.railGaps) >= 20, `rail too close: ${JSON.stringify(m)}`);
    assert.ok(Math.abs(m.widthDelta) <= 1 && Math.abs(m.heightDelta) <= 1, JSON.stringify(m));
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

test("offer loops sleep offscreen and resume only after the checkout closes", async (t) => {
  const { page } = await visit(t, MOVING);
  const offer = page.locator("#oferta");
  const loops = () =>
    offer.evaluate((node) =>
      node
        .getAnimations({ subtree: true })
        .filter((animation) => animation.effect.getTiming().iterations === Infinity)
        .map((animation) => getComputedStyle(animation.effect.target).animationPlayState),
    );
  await frames(page);
  assert.equal(await offer.getAttribute("data-fora"), "");
  assert.deepEqual(await loops(), ["paused", "paused"]);
  await scrollTo(page, CHECKOUT, "center");
  await frames(page);
  assert.equal(await offer.getAttribute("data-fora"), null);
  assert.deepEqual(await loops(), ["running", "running"]);
  await page.locator(CHECKOUT).click();
  const dialog = page.getByRole("dialog", { name: "Finalizar compra" });
  await dialog.locator("canvas").waitFor();
  assert.deepEqual(await loops(), ["paused", "paused"]);
  assert.ok(
    await dialog.evaluate((node) =>
      node
        .getAnimations({ subtree: true })
        .some(
          (animation) =>
            animation.effect.getTiming().iterations === Infinity &&
            animation.playState === "running",
        ),
    ),
  );
  await dialog.getByRole("button", { name: "Fechar checkout" }).click();
  await dialog.waitFor({ state: "hidden" });
  await frames(page);
  assert.deepEqual(await loops(), ["running", "running"]);
});

test("checkout interrupts smooth scrolling and wheel input cannot wake the page", async (t) => {
  const { page } = await visit(t, MOVING);
  await scrollTo(page, CHECKOUT, "center");
  await page.locator("dialog iframe[data-checkout-loaded]").waitFor({ state: "attached" });
  const wasSmooth = await page.locator(CHECKOUT).evaluate((link) => {
    window.dispatchEvent(new WheelEvent("wheel", { deltaY: -300, cancelable: true }));
    const smooth = document.documentElement.classList.contains("lenis-smooth");
    link.click();
    return smooth;
  });
  assert.ok(wasSmooth);
  const dialog = page.getByRole("dialog", { name: "Finalizar compra" });
  const frame = dialog.locator("iframe");
  await frame.waitFor();
  const state = await frame.evaluate((node) => {
    const root = document.documentElement;
    const request = window.requestAnimationFrame;
    let wakes = 0;
    window.requestAnimationFrame = (callback) => {
      wakes++;
      return request(callback);
    };
    node.dispatchEvent(new WheelEvent("wheel", { bubbles: true, deltaY: 250, cancelable: true }));
    window.requestAnimationFrame = request;
    return {
      stopped: root.classList.contains("lenis-stopped"),
      smooth: root.classList.contains("lenis-smooth"),
      pointer: getComputedStyle(node).pointerEvents,
      wakes,
    };
  });
  assert.deepEqual(state, { stopped: true, smooth: false, pointer: "auto", wakes: 0 });
  await dialog.getByRole("button", { name: "Fechar checkout" }).click();
  await page.locator("html:not(.lenis-stopped)").waitFor({ state: "attached" });
  await page.mouse.wheel(0, -300);
  await page.locator("html.lenis-smooth").waitFor({ state: "attached" });
});

for (const hash of ["#oferta", "#video"]) {
  for (const reducedMotion of ["no-preference", "reduce"]) {
    test(`${hash} has a single scroll owner under ${reducedMotion}`, async (t) => {
      const { page } = await visit(t, { ...MOVING, reducedMotion });
      await page.locator("html.lenis").waitFor({ state: "attached" });
      const before = await page.locator(hash).evaluate(node=>[node.getBoundingClientRect().top, getComputedStyle(node).scrollMarginTop, document.fonts.status]);
      const click = await page.locator(`#inicio a[href="${hash}"]`).evaluate((link) => {
        let prevented;
        window.addEventListener("click", (event) => (prevented = event.defaultPrevented), {
          once: true,
        });
        link.click();
        return { prevented, smooth: document.documentElement.classList.contains("lenis-smooth") };
      });
      const animated = reducedMotion === "no-preference";
      assert.deepEqual(click, { prevented: animated, smooth: animated });
      await page.waitForURL(ORIGIN + "/" + hash, { waitUntil: "domcontentloaded" });
      await page.locator("html:not(.lenis-smooth)").waitFor({ state: "attached" });
      const target = page.locator(hash);
      const after = await target.evaluate((node) => [node.getBoundingClientRect().top,scrollY,document.fonts.status,document.documentElement.className]);
      assert.ok(Math.abs(after[0])<2,JSON.stringify({before,after}));
    });
  }
}

test("modified anchor clicks stay with the browser", async (t) => {
  const { page } = await visit(t, MOVING);
  await page.locator("html.lenis").waitFor({ state: "attached" });
  const outcomes = await page.locator('#inicio a[href="#oferta"]').evaluate((link) => {
    const handled = [];
    window.addEventListener("click", (event) => {
      handled.push(event.defaultPrevented);
      // Impede a abertura de outra aba só depois de registrar a decisão da página.
      event.preventDefault();
    });
    for (const key of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, [key]: true }));
    }
    return {
      handled,
      hash: location.hash,
      smooth: document.documentElement.classList.contains("lenis-smooth"),
    };
  });
  assert.deepEqual(outcomes, { handled: [false, false, false, false], hash: "", smooth: false });
});

test("dock ignores one pixel of the returning fold and hides on a full reentry", async (t) => {
  const { page } = await visit(t, MOVING);
  const dock = page.getByRole("complementary", { name: "Oferta" });
  const fold = page.locator("#inicio");
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await fold.evaluate((node) =>
    window.scrollBy(0, Math.ceil(node.getBoundingClientRect().bottom) + 8),
  );
  await dock.waitFor();
  const bottom = await fold.evaluate((node) => {
    window.scrollBy(0, Math.round(node.getBoundingClientRect().bottom) - 1);
    return node.getBoundingClientRect().bottom;
  });
  assert.ok(Math.abs(bottom - 1) <= 0.5);
  await frames(page);
  assert.equal(await dock.count(), 1);
  await scrollTo(page, "#inicio");
  await dock.waitFor({ state: "hidden" });
});

test("dock checkout pauses and resumes the same local workout document", async (t) => {
  const { page } = await visit(t, MOVING);
  const workout = await openWorkout(page);
  const active = workout.locator("html:not([data-paused])");
  await active.waitFor({ state: "attached" });
  await active.evaluate((root) => {
    root.dataset.session = "original";
  });
  await scrollTo(page,"#app");
  await page.getByRole("complementary", { name: "Oferta" }).getByRole("link").click();
  const dialog = page.getByRole("dialog", { name: "Finalizar compra" });
  await dialog.waitFor();
  await workout.locator("html[data-paused]").waitFor({ state: "attached" });
  await dialog.getByRole("button", { name: "Fechar checkout" }).click();
  await active.waitFor({ state: "attached" });
  assert.equal(await active.getAttribute("data-session"), "original");
  await workout.getByText("1 série anotada de 12").waitFor();
});

test("late motion import never hides an already visible offer", async (t) => {
  const { page } = await visit(t, MOVING);
  let release;
  const delayed = new Promise((resolve) => {
    release = resolve;
  });
  t.after(release);
  await page.route("**/choreographies-*.js", async (route) => {
    await delayed;
    await route.fallback();
  });
  const loading = page.waitForRequest("**/choreographies-*.js");
  await scrollTo(page, "#oferta");
  await loading;
  const article = page.locator("#oferta").getByRole("article");
  await article.evaluate((node) => {
    const targets = [node, node.querySelector("li")];
    window.hiddenTargets = [];
    const observer = new MutationObserver((records) => {
      for (const { target, oldValue } of records) {
        if (target.style.opacity === "0" || /opacity:\s*0;/.test(oldValue))
          window.hiddenTargets.push(target.tagName);
      }
    });
    targets.forEach((target) =>
      observer.observe(target, { attributeFilter: ["style"], attributeOldValue: true }),
    );
  });
  release();
  await page.locator("html.movimento-pronto").waitFor({ state: "attached" });
  await frames(page);
  assert.deepEqual(await page.evaluate(() => window.hiddenTargets), []);
});

test("the reading fallback never overwrites an active Anime reveal", async (t) => {
  const { page } = await visit(t, {
    ...MOVING,
    init: () => {
      // Avança só o relógio de segurança durante o primeiro quadro intermediário.
      const schedule = window.setTimeout;
      window.pendingSweeps = [];
      window.setTimeout = (callback, delay, ...args) => {
        if (delay === 2500) window.pendingSweeps.push(callback);
        return schedule(callback, delay, ...args);
      };
    },
  });
  await scrollTo(page, "#espelho");
  await page.locator("html.movimento-pronto").waitFor({ state: "attached" });
  const article = page.locator("#oferta").getByRole("article");
  const result = await article.evaluate((node) => {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("No intermediate reveal frame")), 5000);
      const observer = new MutationObserver(() => {
        const before = Number(node.style.opacity);
        if (!(before > 0 && before < 0.99)) return;
        observer.disconnect();
        clearTimeout(timeout);
        window.pendingSweeps.forEach((run) => run());
        resolve({ before, after: Number(node.style.opacity) });
      });
      observer.observe(node, { attributeFilter: ["style"] });
      node.scrollIntoView({ behavior: "instant" });
    });
  });
  assert.equal(result.after, result.before);
});

test("touch checkout caps drawing, keeps the buffer across header changes and sleeps offscreen", async (t) => {
  const { page } = await visit(t, { ...MOVING, hasTouch: true });
  await page.locator(CHECKOUT).click();
  const dialog = page.getByRole("dialog", { name: "Finalizar compra" });
  const canvas = dialog.locator("canvas");
  await canvas.waitFor();
  // O formulário real é mais alto que a janela. O stub precisa permitir oclusão total do modelo.
  await dialog.locator("iframe").evaluate((node) => {
    node.style.setProperty("height", "1600px", "important");
  });
  await frames(page);
  const sample = await canvas.evaluate(async (node) => {
    const context = node.getContext("2d");
    const stroke = context.stroke;
    window.draws = 0;
    window.resets = 0;
    context.stroke = function (...args) {
      window.draws++;
      return stroke.apply(this, args);
    };
    new MutationObserver((entries) => (window.resets += entries.length)).observe(node, {
      attributeFilter: ["width", "height"],
    });
    // ResizeObserver entrega dimensões fracionárias mesmo com o mesmo clientWidth.
    const host = node.parentElement;
    const width = host.clientWidth;
    host.style.width = width + 0.125 + "px";
    const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const start = await next();
    window.draws = 0;
    let end;
    for (let index = 0; index < 12; index++) end = await next();
    return { elapsed: end - start, draws: window.draws, delta: host.clientWidth - width };
  });
  assert.equal(sample.delta, 0);
  assert.ok(
    sample.draws > 0 && sample.draws <= Math.ceil(sample.elapsed * 0.03) + 1,
    JSON.stringify(sample),
  );
  const title = dialog.locator("#checkout-title");
  await dialog.getByRole("button", { name: "Ir para o pagamento" }).click();
  await title.waitFor({ state: "hidden" });
  const payment = dialog.getByRole("region", { name: "Formulário de pagamento" });
  await payment.evaluate((node) => node.parentElement.scrollTo({ top: 1200, behavior: "instant" }));
  await frames(page);
  const paused = await page.evaluate(() => window.draws);
  await frames(page);
  assert.equal(await page.evaluate(() => window.draws), paused);
  assert.equal(await title.isVisible(), false);
  await payment.evaluate((node) => node.parentElement.scrollTo({ top: 0, behavior: "instant" }));
  await title.waitFor({ state: "visible" });
  await frames(page);
  await frames(page);
  assert.ok(await page.evaluate((before) => window.draws > before, paused));
  assert.equal(await page.evaluate(() => window.resets), 0);

  // A microtarefa de mutação precede o próximo RAF. Só conta o traço no buffer novo.
  const resized = await canvas.evaluate((node) => {
    const initialWidth = node.width;
    const context = node.getContext("2d");
    const stroke = context.stroke;
    let draws = 0;
    context.stroke = function (...args) {
      if (node.width !== initialWidth) draws++;
      return stroke.apply(this, args);
    };
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Canvas resize missing")), 3000);
      const observer = new MutationObserver(() => {
        observer.disconnect();
        clearTimeout(timer);
        resolve({ shrank: node.width < initialWidth, draws });
      });
      observer.observe(node, { attributeFilter: ["width"] });
      node.parentElement.style.width = "240px";
    });
  });
  assert.deepEqual(resized, { shrank: true, draws: 1 });
});
