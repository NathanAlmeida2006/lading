// Alcance (src/infra/reach.js): Pixel e Clarity são portas independentes; o `viu_preco` do Clarity não depende do Pixel.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createReach } from "../../src/infra/reach.js";

function measure({ isPixelOn, isClarityOn }) {
  const before = {
    IntersectionObserver: globalThis.IntersectionObserver,
    document: globalThis.document,
  };
  let deliver = null;
  globalThis.IntersectionObserver = class {
    constructor(cb) {
      deliver = cb;
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  globalThis.document = {
    querySelector() {},
    addEventListener() {},
    removeEventListener() {},
    getElementById: (id) => ({ id }),
  };
  const clarityEvents = [];
  const pixelEvents = [];
  try {
    const stop = createReach({
      subscribeToConsent: () => () => {},
      pixel: {
        isEligible: () => isPixelOn,
        loadPixel() {},
        sendEvent: (name) => (isPixelOn ? pixelEvents.push(name) > 0 : false),
      },
      clarity: {
        isEligible: () => isClarityOn,
        loadClarity() {},
        sendEvent: (name) => clarityEvents.push(name),
      },
    }).startMeasurement({ oferta: { etapa: 7 } });
    const offer = { isIntersecting: true, target: { id: "oferta" } };
    deliver?.([offer]);
    deliver?.([offer]);
    stop();
    return { hasObserver: deliver !== null, clarityEvents, pixelEvents };
  } finally {
    Object.assign(globalThis, before);
  }
}

test("Offer reach without Meta Pixel does not imply a price view", () => {
  const r = measure({ isPixelOn: false, isClarityOn: true });
  assert.deepEqual(r.clarityEvents, ["viu_oferta"]);
  assert.deepEqual(r.pixelEvents, []);
});

test("Both providers record offer reach once, independently of price visibility", () => {
  const r = measure({ isPixelOn: true, isClarityOn: true });
  assert.deepEqual(r.pixelEvents, ["ViewContent"]);
  assert.deepEqual(r.clarityEvents, ["viu_oferta"]);
});

test("o alcance nao carrega nem revoga rastreador: so observa as secoes", () => {
  const before = {
    IntersectionObserver: globalThis.IntersectionObserver,
    document: globalThis.document,
  };
  const chamadas = [];
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  globalThis.document = {
    querySelector() {},
    addEventListener() {},
    removeEventListener() {},
    getElementById: (id) => ({ id }),
  };
  try {
    const stop = createReach({
      subscribeToConsent: () => () => {},
      pixel: {
        isEligible: () => true,
        loadPixel: () => chamadas.push("pixel"),
        sendEvent: () => true,
      },
      clarity: {
        isEligible: () => true,
        loadClarity: () => chamadas.push("clarity"),
        sendEvent: () => true,
      },
    }).startMeasurement({ oferta: { etapa: 7 } });
    stop();
    assert.deepEqual(chamadas, []);
  } finally {
    Object.assign(globalThis, before);
  }
});

test("The observer remains available with both providers blocked", () => {
  const r = measure({ isPixelOn: false, isClarityOn: false });
  assert.equal(r.hasObserver, true);
  assert.deepEqual(r.pixelEvents, []);
  assert.deepEqual(r.clarityEvents, []);
});

test("The price event requires the offer block and half of the amount in the active tab once", () => {
  const before = {
    IntersectionObserver: globalThis.IntersectionObserver,
    document: globalThis.document,
  };
  const amount = {};
  const offer = { querySelector: () => amount };
  let deliver;
  globalThis.IntersectionObserver = class {
    constructor(cb, options) {
      if (Array.isArray(options.threshold)) deliver = cb; // o observador do preco
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  globalThis.document = {
    addEventListener() {},
    removeEventListener() {},
    hidden: false,
    querySelector: () => offer,
    getElementById: () => null,
  };
  const events = [];
  try {
    createReach({
      subscribeToConsent: () => () => {},
      pixel: { isEligible: () => false, sendEvent: () => false },
      clarity: { isEligible: () => true, sendEvent: (name) => events.push(name) },
    }).startMeasurement();
    const see = (isIntersecting, intersectionRatio) =>
      deliver([
        { target: offer, isIntersecting },
        { target: amount, intersectionRatio },
      ]);
    see(true, 0.49);
    see(false, 1);
    globalThis.document.hidden = true;
    see(true, 1);
    assert.deepEqual(events, []);
    globalThis.document.hidden = false;
    see(true, 0.5);
    see(true, 1);
    assert.deepEqual(events, ["viu_preco"]);
  } finally {
    Object.assign(globalThis, before);
  }
});

test("Section reach survives observer recreation on consent changes", () => {
  const before = {
    IntersectionObserver: globalThis.IntersectionObserver,
    document: globalThis.document,
  };
  const delivers = [];
  globalThis.IntersectionObserver = class {
    constructor(cb) {
      delivers.push(cb);
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  globalThis.document = {
    querySelector() {},
    addEventListener() {},
    removeEventListener() {},
    getElementById: (id) => ({ id }),
  };
  const events = [];
  let notify;
  try {
    createReach({
      subscribeToConsent: (fn) => ((notify = fn), () => {}),
      pixel: { isEligible: () => false, sendEvent: () => false },
      clarity: { isEligible: () => true, sendEvent: (name) => events.push(name) },
    }).startMeasurement({ oferta: { etapa: 7 }, faq: { etapa: 5 } });
    const hit = (id) => ({ isIntersecting: true, target: { id } });
    delivers[1]([hit("oferta"), hit("oferta"), { isIntersecting: false, target: { id: "faq" } }]);
    notify();
    delivers[2]([hit("oferta"), hit("faq"), hit("fora")]);
    assert.deepEqual(events, ["viu_oferta", "viu_faq"]);
  } finally {
    Object.assign(globalThis, before);
  }
});
