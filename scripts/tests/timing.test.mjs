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
  COVERS,
  OBJECTS_3D,
  TRACK_SCROLL_MS,
  DO_IT_BEAT,
  LOOP_MS,
} from "../../src/sections/video/timing.js";

const estagios = TIMELINE.map(([, estagio]) => estagio);

test("TIMELINE tem batidas estritamente crescentes", () => {
  for (let i = 1; i < TIMELINE.length; i++) {
    assert.ok(TIMELINE[i][0] > TIMELINE[i - 1][0], `item ${i}`);
  }
});

test("each shot occurs once within its stage", () => {
  const shots = TIMELINE.map(([, stage, shot = 0]) => `${stage}:${shot}`);
  assert.equal(new Set(shots).size, shots.length);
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
  const firstModel = TIMELINE.find(([, stage]) => stage === STAGES.l3d);
  assert.equal(getBeatTime(firstModel[0]), INTRO_MS);
});

test("the original editing pace runs model changes every half beat and covers every beat", () => {
  const models = TIMELINE.filter(([, stage]) => stage === STAGES.l3d);
  const [loadAt] = TIMELINE.find(([, stage]) => stage === STAGES.load);
  assert.equal(models.length, OBJECTS_3D.length);
  for (const [index, [at, , shot = 0]] of models.entries()) {
    assert.equal(shot, index);
    assert.equal((models[index + 1]?.[0] ?? loadAt) - at, index === 0 ? 2 : 0.5);
  }
  const [trackAt] = TIMELINE.find(([, stage]) => stage === STAGES.track);
  const covers = TIMELINE.filter(([, stage]) => stage >= STAGES.cover && stage < STAGES.track);
  assert.equal(covers.length, COVERS.length);
  for (const [index, [at]] of covers.entries()) {
    assert.equal((covers[index + 1]?.[0] ?? trackAt) - at, 1);
  }
  const [bridgeAt] = TIMELINE.find(([, stage]) => stage === STAGES.bridge);
  assert.equal((bridgeAt - trackAt) * BEAT_MS, TRACK_SCROLL_MS);
});

test("the loop restarts after the final stage has been shown", () => {
  assert.deepEqual(TIMELINE.at(-1), [DO_IT_BEAT, STAGES.doIt]);
  assert.ok(LOOP_MS > getBeatTime(DO_IT_BEAT));
});
