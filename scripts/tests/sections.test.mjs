// Seções e alcance (src/content/sections.js): ordem, índice e mapa de alcance das seções mensuradas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import {
  SECTIONS,
  SECTIONS_BY_ID,
  INDEX_SECTION_IDS,
  REACH_BY_ID,
} from "../../src/content/sections.js";

test("canonical stages advance through the indexed sections", () => {
  const indexed = INDEX_SECTION_IDS.map((id) => SECTIONS_BY_ID[id]);
  for (let i = 1; i < indexed.length; i++) {
    assert.ok(indexed[i].canonicalStage >= indexed[i - 1].canonicalStage, indexed[i].id);
  }
});

test("a ordem dos ids e exatamente a atual", () => {
  assert.deepEqual(
    SECTIONS.map((s) => s.id),
    [
      "inicio",
      "app",
      "demo",
      "espelho",
      "social-vibe",
      "prova-social",
      "video",
      "amostra",
      "oferta",
      "objecoes",
      "rodape-legal",
    ],
  );
});

test("INDEX_SECTION_IDS traz so as secoes presentes e indexadas", () => {
  assert.deepEqual(INDEX_SECTION_IDS, ["inicio", "espelho", "oferta", "objecoes"]);
});

test("REACH_BY_ID tem so secoes presentes da lista de alcance", () => {
  assert.deepEqual(Object.keys(REACH_BY_ID), [
    "app",
    "demo",
    "social-vibe",
    "prova-social",
    "video",
    "oferta",
    "objecoes",
  ]);
});

test("video, app e demo entram no alcance como suplementares (canonico false), na etapa 1", () => {
  assert.deepEqual(REACH_BY_ID.demo, { etapa: 1, canonico: false });
  assert.deepEqual(REACH_BY_ID.video, { etapa: 1, canonico: false });
  assert.deepEqual(REACH_BY_ID.app, { etapa: 1, canonico: false });
});

// Registro e árvore JSX nos dois sentidos: o alcance acha a seção pelo id, e uma seção sem registro (ou registro sem seção) é bug.
test("o registro e a arvore tem as mesmas secoes, nos dois sentidos", () => {
  const dir = new URL("../../src/", import.meta.url);
  const jsx = readdirSync(dir, { recursive: true })
    .filter((f) => f.endsWith(".jsx"))
    .map((f) => readFileSync(new URL(f, dir), "utf8"))
    .join("\n");
  const naArvore = new Set(
    [...jsx.matchAll(/<(?:section|footer)\b[^>]*?\bid="([^"]+)"/g)].map((m) => m[1]),
  );
  for (const id of naArvore)
    assert.ok(SECTIONS_BY_ID[id], `${id} esta na arvore e falta no registro`);
  for (const { id, isPresent: presente } of SECTIONS)
    if (presente) assert.ok(naArvore.has(id), `${id} esta no registro e falta na arvore`);
});

test("objecoes vai para { etapa: 9, canonico: true }", () => {
  assert.deepEqual(REACH_BY_ID.objecoes, { etapa: 9, canonico: true });
});

test("oferta tem canonico undefined (vira ViewContent, nao secao canonica)", () => {
  assert.equal(REACH_BY_ID.oferta.canonico, undefined);
});

test("SECTIONS_BY_ID acha cada secao pelo id", () => {
  for (const secao of SECTIONS) {
    assert.equal(SECTIONS_BY_ID[secao.id], secao, secao.id);
  }
});

// O alcance e o índice acham a seção por document.getElementById: um id do registro que o JSX não usa e uma seção muda.
test("cada secao presente do registro tem o mesmo id no JSX", () => {
  const dir = new URL("../../src/", import.meta.url);
  const jsx = readdirSync(dir, { recursive: true })
    .filter((f) => f.endsWith(".jsx"))
    .map((f) => readFileSync(new URL(f, dir), "utf8"))
    .join("\n");
  for (const { id, isPresent: presente } of SECTIONS)
    if (presente) assert.ok(jsx.includes(`id="${id}"`), id);
});
