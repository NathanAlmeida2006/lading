import { test } from "node:test";
import assert from "node:assert/strict";

const START = 1_800_000_000_000;
const DAY_MS = 86_400_000;

async function setup(t) {
  const saved = new Map();
  const previous = { window: globalThis.window, document: globalThis.document };
  const browser = Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, value) => saved.set(key, value),
    },
  });
  const page = Object.assign(new EventTarget(), { hidden: false });
  globalThis.window = browser;
  globalThis.document = page;
  t.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[name];
      else globalThis[name] = value;
    }
  });
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: START });
  const load = async (suffix) =>
    (await import(`../../src/infra/checkoutCountdown.js?${encodeURIComponent(t.name + suffix)}`))
      .watchCheckoutCountdown;
  return { saved, browser, page, watch: await load("open"), reload: () => load("reload") };
}

test("the first checkout starts 24 hours and reopening after a reload keeps its deadline", async (t) => {
  const { watch, reload, saved } = await setup(t);
  const ticks = [];
  const stop = watch((seconds) => ticks.push(seconds));
  assert.deepEqual(ticks, [86_400]);
  t.mock.timers.tick(1000);
  assert.equal(ticks.at(-1), 86_399);
  stop();
  t.mock.timers.tick(3_599_000);
  assert.equal(ticks.at(-1), 86_399);
  const reopen = await reload();
  const stopReopen = reopen((seconds) => ticks.push(seconds));
  assert.equal(ticks.at(-1), 82_800);
  assert.deepEqual([...saved.values()], [JSON.stringify(START + DAY_MS)]);
  stopReopen();
});

test("the countdown stops at zero and stays expired after reload", async (t) => {
  const { watch, reload } = await setup(t);
  const ticks = [];
  const stop = watch((seconds) => ticks.push(seconds));
  t.mock.timers.tick(DAY_MS);
  t.mock.timers.tick(60_000);
  assert.deepEqual(ticks, [86_400, 0]);
  stop();
  const reopen = await reload();
  const stopReopen = reopen((seconds) => ticks.push(seconds));
  assert.deepEqual(ticks, [86_400, 0, 0]);
  stopReopen();
});

test("hidden pages resync on return and tabs converge to the earlier deadline", async (t) => {
  const { watch, page, browser, saved } = await setup(t);
  const ticks = [];
  const stop = watch((seconds) => ticks.push(seconds));
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  t.mock.timers.tick(7_200_000);
  assert.equal(ticks.at(-1), 86_400);
  page.hidden = false;
  page.dispatchEvent(new Event("visibilitychange"));
  assert.equal(ticks.at(-1), 79_200);

  const [key] = saved.keys();
  saved.set(key, JSON.stringify(START + DAY_MS + 1000));
  browser.dispatchEvent(Object.assign(new Event("storage"), { key }));
  assert.equal(saved.get(key), JSON.stringify(START + DAY_MS));
  saved.set(key, JSON.stringify(START + DAY_MS - 1000));
  browser.dispatchEvent(Object.assign(new Event("storage"), { key }));
  assert.equal(ticks.at(-1), 79_199);
  stop();
});
