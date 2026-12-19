// Relógio do vídeo (src/sections/video/timing.js): linha do tempo em batidas, estágios e duração da rodada.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BEAT_MS,
  INTRO_MS,
  HOOK_BEAT,
  getBeatTime,
  STAGES,
  TIMELINE,
  DO_IT_BEAT,
  LOOP_MS,
} from "../../src/sections/video/timing.js";

const estagios = TIMELINE.map(([, estagio]) => estagio);

test("TIMELINE tem batidas estritamente crescentes", () => {
  for (let i = 1; i < TIMELINE.length; i++) {
    assert.ok(TIMELINE[i][0] > TIMELINE[i - 1][0], `item ${i}`);
  }
});

test("nenhum estagio se repete na TIMELINE", () => {
  assert.equal(new Set(estagios).size, estagios.length);
});

// Adaptação: as capas usam STAGES.cover + i (cada capa é um índice próprio), por isso o teste confere o intervalo e não só os nomes.
test("todo estagio da TIMELINE e um indice valido de STAGES, e todo estagio nomeado aparece na TIMELINE", () => {
  for (const estagio of estagios) {
    assert.ok(
      Number.isInteger(estagio) && estagio >= STAGES.hook && estagio <= STAGES.doIt,
      `estagio ${estagio}`,
    );
  }
  for (const [name, estagio] of Object.entries(STAGES)) {
    assert.ok(estagios.includes(estagio), name);
  }
});

test("getBeatTime(0) e o INTRO_MS, e getBeatTime(n) = INTRO_MS + n * BEAT_MS", () => {
  assert.equal(getBeatTime(0), INTRO_MS);
  assert.equal(getBeatTime(7), INTRO_MS + 7 * BEAT_MS);
});

test("o gancho abre em zero e e o primeiro estagio, antes do L 3D", () => {
  assert.deepEqual(TIMELINE[0], [HOOK_BEAT, STAGES.hook]);
  assert.ok(Math.abs(getBeatTime(HOOK_BEAT)) < 1e-6);
  assert.ok(getBeatTime(TIMELINE[1][0]) === INTRO_MS && TIMELINE[1][1] === STAGES.l3d);
});

test("the loop restarts after the final stage has been shown", () => {
  assert.deepEqual(TIMELINE.at(-1), [DO_IT_BEAT, STAGES.doIt]);
  assert.ok(LOOP_MS > getBeatTime(DO_IT_BEAT));
});
