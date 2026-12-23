// Entradas públicas, contrato de envio e limites da coleta na página.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readTrackerEnv } from "../../src/infra/config.js";

for (const [flag, enabled] of [
  [undefined, false],
  [false, false],
  ["false", false],
  ["0", false],
  [0, false],
  ["", false],
  ["enabled", false],
  [" true ", false],
  [true, true],
  ["true", true],
  ["1", true],
]) {
  test("Development analytics flag " + JSON.stringify(flag) + " has explicit semantics", () => {
    for (const key of ["VITE_META_PIXEL_ID", "VITE_CLARITY_ID"]) {
      const env = { [key]: " id ", VITE_ENABLE_PIXEL_DEV: flag };
      assert.equal(readTrackerEnv(env, key), enabled ? "id" : null);
      assert.equal(readTrackerEnv({ ...env, PROD: true }, key), "id");
      assert.equal(readTrackerEnv({ ...env, PROD: true, [key]: "  " }, key), null);
    }
  });
}

test("The template exposes only the approved analytics variables", () => {
  const template = readFileSync(new URL("../../.env.example", import.meta.url), "utf8");
  const keys = [...template.matchAll(/^VITE_(\w+)=/gm)].map((match) => match[1]);
  assert.deepEqual(keys.sort(), ["CLARITY_ID", "ENABLE_PIXEL_DEV", "META_PIXEL_ID"]);
});

test("The CSP only permits the approved script and collection origins", () => {
  const headers = readFileSync(new URL("../../public/_headers", import.meta.url), "utf8");
  const origins = (directive) =>
    headers
      .split(directive + " ")[1]
      .split(";")[0]
      .split(" ")
      .filter((part) => !part.startsWith("'sha256-"));
  assert.deepEqual(origins("script-src"), [
    "'self'",
    "https://connect.facebook.net",
    "https://www.clarity.ms",
    "https://scripts.clarity.ms",
    "https://checkout.hotmart.com/lib/hotmart-checkout-elements.js",
  ]);
  assert.deepEqual(origins("base-uri"), ["'none'"]);
  assert.deepEqual(origins("connect-src"), [
    "'self'",
    "https://www.facebook.com",
    "https://*.clarity.ms",
    "https://c.bing.com",
  ]);
});
