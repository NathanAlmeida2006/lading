// Dobra: o "Saiba mais" leva à oferta na mesma aba, sem virar link de checkout. Teste estático de texto, como o da doca;
// a rolagem suave em si é prova de navegador.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const src = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src");
const readSource = (relativePath) => readFileSync(join(src, relativePath), "utf8");

test('Fold: a single CtaButton to "#oferta", no position, labelled "Saiba mais"', () => {
  const buttons = readSource("sections/Fold.jsx").match(/<CtaButton\b[^>]*>/g) ?? [];
  assert.equal(buttons.length, 1);
  assert.match(buttons[0], /\shref="#oferta"/);
  assert.match(buttons[0], /\slabel=\{CONTENT\.fold\.cta\}/);
  assert.doesNotMatch(buttons[0], /\sposition=/);
  assert.match(
    readSource("content/content.js"),
    /\bfold:\s*\{[^]*?\bcta:\s*"Saiba mais",[^]*?\bmechanism:/,
  );
  assert.match(readSource("sections/ValueStack.jsx"), /<section\s+id="oferta"/);
});

test("CtaButton: with href builds no checkout or data-posicao, and an anchor stays in the same tab", () => {
  const button = readSource("components/ui/CtaButton.jsx");
  assert.ok(button.includes("href={href ?? buildCheckoutUrl(params)}"));
  assert.ok(button.includes('target={href?.startsWith("http") ? "_blank" : undefined}'));
  assert.ok(button.includes("data-posicao={href ? undefined : position}"));
});

test("Lenis keeps anchors enabled", () => {
  assert.match(readSource("sensory/scroll.js"), /new Lenis\(\{[^}]*\banchors:\s*true\b/);
});

test("Fold: min-height is 86 in svh (ui.js) and in the vh fallback (residual.css)", () => {
  assert.match(readSource("app/ui.js"), /export const PANEL = `[^`]*\bmin-h-\[86svh\]/);
  assert.match(readSource("styles/residual.css"), /\.panel-cover\s*\{\s*min-height:\s*86vh;/);
});
