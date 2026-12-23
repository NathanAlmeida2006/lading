// A prévia só roda enquanto pode se mover e cancela todas as assinaturas ao desmontar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { setCheckoutOpen, setPaused } from "../../src/sensory/pause.js";
import { watchPlayback } from "../../src/sections/video/playback.js";

const document = new EventTarget();
document.documentElement = { toggleAttribute() {}, classList: { toggle() {} } };
document.hidden = false;
globalThis.document = document;
const media = new EventTarget();
media.matches = false;
globalThis.window = {
  matchMedia(query) {
    assert.equal(query, "(prefers-reduced-motion: reduce)");
    return media;
  },
};

let observer;
globalThis.IntersectionObserver = class {
  constructor(callback, options) {
    this.thresholds = options?.threshold;
    this.callback = callback;
    observer = this;
  }
  observe(target) {
    this.target = target;
  }
  disconnect() {
    this.callback = null;
  }
};
const deliver = (isIntersecting, intersectionRatio = Number(isIntersecting)) =>
  observer.callback?.([{ isIntersecting, intersectionRatio }]);
const setHidden = (hidden) => {
  document.hidden = hidden;
  document.dispatchEvent(new Event("visibilitychange"));
};
const setReduced = (matches) => {
  media.matches = matches;
  media.dispatchEvent(new Event("change"));
};

test("starts on entry, stops offscreen, and restarts on reentry without a click", (t) => {
  const preview = {};
  const changes = [];
  t.after(watchPlayback(preview, (shouldPlay) => changes.push(shouldPlay)));
  assert.equal(observer.target, preview);
  assert.deepEqual(changes, []);
  deliver(true);
  deliver(true);
  deliver(false);
  deliver(false);
  deliver(true);
  assert.deepEqual(changes, [true, false, true]);
});

test("waits until global pause, reduced motion, and tab visibility all allow playback", (t) => {
  setReduced(true);
  const changes = [];
  const stop = watchPlayback({}, (shouldPlay) => changes.push(shouldPlay));
  t.after(() => {
    stop();
    setHidden(false);
    setReduced(false);
    setPaused(false);
  });

  deliver(true);
  assert.deepEqual(changes, []);
  setReduced(false);
  setPaused(true);
  setHidden(true);
  setPaused(false);
  assert.deepEqual(changes, [true, false]);
  setHidden(false);
  setReduced(true);
  setReduced(false);
  assert.deepEqual(changes, [true, false, true, false, true]);

  stop();
  setPaused(true);
  setReduced(true);
  setHidden(true);
  deliver(false);
  assert.deepEqual(changes, [true, false, true, false, true]);
});

test("preview starts at one percent and ignores jitter until the exit threshold", (t) => {
  const changes = [];
  t.after(watchPlayback({}, (playing) => changes.push(playing)));
  deliver(true, 0);
  deliver(true, 0.009);
  assert.deepEqual(changes, []);
  deliver(true, 0.01);
  deliver(true, 0.004);
  deliver(true, 0.001);
  assert.deepEqual(changes, [true]);
  deliver(true, 0.0009);
  deliver(true, 0.005);
  assert.deepEqual(changes, [true, false]);
  deliver(true, 0.01);
  deliver(false, 0);
  assert.deepEqual(changes, [true, false, true, false]);
  assert.ok(observer.thresholds.includes(0.001) && observer.thresholds.includes(0.01));
});

test("checkout suspends the preview without clearing the visitor's pause", (t) => {
  const changes = [];
  const stop = watchPlayback({}, (playing) => changes.push(playing));
  t.after(() => {
    stop();
    setCheckoutOpen(false);
    setPaused(false);
  });
  deliver(true);
  setCheckoutOpen(true);
  setCheckoutOpen(false);
  assert.deepEqual(changes, [true, false, true]);
  setCheckoutOpen(true);
  setPaused(true);
  setCheckoutOpen(false);
  assert.deepEqual(changes, [true, false, true, false]);
  setPaused(false);
  assert.deepEqual(changes, [true, false, true, false, true]);
});
