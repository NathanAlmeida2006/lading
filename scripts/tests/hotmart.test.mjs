import { test } from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../../src/infra/config.js";
import { buildCheckoutUrl } from "../../src/infra/params.js";

const flush = () => new Promise(setImmediate);

async function harness(t) {
  const prior = { window: globalThis.window, document: globalThis.document };
  const scripts = [];
  const links = [];
  const mounts = [];
  globalThis.window = {};
  globalThis.document = {
    createElement(tag) {
      return {
        tag,
        remove() {
          this.removed = true;
        },
      };
    },
    head: {
      append(...nodes) {
        for (const node of nodes) {
          if (node.tag === "link") links.push(node);
          else {
            assert.equal(node.tag, "script");
            scripts.push(node);
          }
        }
      },
    },
  };
  t.after(() => {
    for (const [name, value] of Object.entries(prior)) {
      if (value === undefined) delete globalThis[name];
      else globalThis[name] = value;
    }
  });
  const { mountHotmartCheckout } = await import(
    `../../src/infra/hotmart.js?test=${encodeURIComponent(t.name)}`
  );
  return {
    scripts,
    links,
    mounts,
    mount(container, params = {}, signal = new AbortController().signal) {
      return mountHotmartCheckout(container, new URL(buildCheckoutUrl(params)), signal);
    },
    loadSdk() {
      window.checkoutElements = {
        init(mode, options) {
          assert.equal(mode, "inlineCheckout");
          return {
            mount(container) {
              container.frame = {};
              mounts.push({ container, options });
            },
          };
        },
      };
      scripts.at(-1).onload();
    },
  };
}

function slot() {
  return {
    frame: null,
    querySelector(tag) {
      assert.equal(tag, "iframe");
      return this.frame;
    },
    replaceChildren() {
      this.frame = null;
    },
  };
}

test("Checkout Elements connects in parallel and receives the direct offer and campaign", async (t) => {
  const hotmart = await harness(t);
  const first = slot();
  const second = slot();
  assert.equal(hotmart.links.length, 0);
  assert.equal(hotmart.scripts.length, 0);
  const checkout = hotmart.mount(first, { utm_source: "ig", utm_content: "ad7", fbclid: "fb1" });
  const other = hotmart.mount(second);
  assert.deepEqual(
    hotmart.links.map(({ rel, href }) => ({ rel, href })),
    [{ rel: "preconnect", href: "https://pay.hotmart.com" }],
  );
  assert.equal(hotmart.mounts.length, 0);
  assert.equal(hotmart.scripts.length, 1);
  assert.equal(
    hotmart.scripts[0].src,
    "https://checkout.hotmart.com/lib/hotmart-checkout-elements.js",
  );
  assert.equal(hotmart.scripts[0].async, true);
  hotmart.loadSdk();
  await flush();

  const { options } = hotmart.mounts[0];
  assert.equal(options.offer, "bw0pz7t3");
  assert.equal(options.offer, new URL(CONFIG.checkout.url).searchParams.get("off"));
  assert.deepEqual(options.prefilledInfo, { sck: "ad7" });
  assert.deepEqual(options.visibilityOptions, {
    utm_source: "ig",
    utm_content: "ad7",
    fbclid: "fb1",
    src: "ig",
  });
  assert.equal(first.frame.title, "Pagamento do Protocolo Lithium na Hotmart");
  options.onLoad();
  hotmart.mounts[1].options.onLoad();
  await Promise.all([checkout, other]);
});

test("a failed SDK request clears the script and allows another purchase attempt", async (t) => {
  const hotmart = await harness(t);
  const container = slot();
  const first = hotmart.mount(container);
  hotmart.scripts[0].onerror();
  await assert.rejects(first, { message: "hotmart_sdk_unavailable" });
  assert.equal(hotmart.scripts[0].removed, true);
  assert.equal(container.frame, null);

  const retry = hotmart.mount(container);
  assert.equal(hotmart.scripts.length, 2);
  hotmart.loadSdk();
  await flush();
  hotmart.mounts[0].options.onLoad();
  await retry;
});

test("a stalled checkout times out and an aborted attempt removes its frame", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const hotmart = await harness(t);
  const container = slot();
  const stalled = hotmart.mount(container);
  hotmart.loadSdk();
  await flush();
  t.mock.timers.tick(15_000);
  await assert.rejects(stalled, { message: "hotmart_checkout_timeout" });
  assert.equal(container.frame, null);

  const controller = new AbortController();
  const retry = hotmart.mount(container, {}, controller.signal);
  await flush();
  assert.ok(container.frame);
  hotmart.mounts[0].options.onLoadDataError();
  assert.ok(container.frame, "a resposta antiga não remove a tentativa atual");
  controller.abort();
  await assert.rejects(retry, { message: "hotmart_checkout_cancelled" });
  assert.equal(container.frame, null);
});
