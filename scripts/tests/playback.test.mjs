// A prévia só roda enquanto pode se mover e cancela todas as assinaturas ao desmontar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { setPaused } from "../../src/sensory/pause.js";
import { watchPlayback } from "../../src/sections/video/playback.js";

const document = new EventTarget();
document.documentElement = { toggleAttribute() {} };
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
  constructor(callback) {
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
const deliver = (isIntersecting) => observer.callback?.([{ isIntersecting }]);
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
