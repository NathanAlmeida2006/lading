import { LOOP_MS, TIMELINE, getBeatTime } from "./timing.js";

/**
 * Agenda um `onStage(stage)` por [batida, estágio] da `linha`, no relógio da rodada (`t0`, na escala de `agora`), e não em cadeia:
 * nenhum estágio depende do anterior. Devolve a hora prevista de cada estágio (`horas`: quem anima por dentro conta dela), os timers
 * e `cancelar` (idempotente). `agora` é injetável só para teste.
 * @param {Array<[number, number]>} timeline - Pares [batida, estágio].
 * @param {number} t0 - Início da rodada, na escala de `now`.
 * @param {(stage: number) => void} onStage - Chamado em cada estágio.
 * @param {() => number} [now] - Relógio, injetável só para teste.
 * @returns {{times: Object<number, number>, timers: number[], cancel: () => void}}
 */
export function scheduleStages(timeline, t0, onStage, now = () => performance.now()) {
  const times = {};
  const timers = timeline.map(([beat, stage]) => {
    times[stage] = t0 + getBeatTime(beat);
    return setTimeout(() => onStage(stage), getBeatTime(beat) - (now() - t0));
  });
  return { times, timers, cancel: () => timers.forEach(clearTimeout) };
}

/** @typedef {{stage: number, times: Record<number, number>, origin: number}} PreviewFrame */

/**
 * Recomeça a sequência após o último take. Cancelar limpa a rodada atual e o próximo reinício.
 * @param {(frame: PreviewFrame) => void} onStage - Publica o estágio e seu relógio.
 * @param {() => number} [now] - Relógio injetável para teste.
 * @returns {() => void} Cancela a reprodução.
 */
export function scheduleLoop(onStage, now = () => performance.now()) {
  let cancelStages;
  let nextRound;
  const start = () => {
    cancelStages?.();
    const origin = now();
    const round = scheduleStages(
      TIMELINE,
      origin,
      (stage) => onStage({ stage, times: round.times, origin }),
      now,
    );
    cancelStages = round.cancel;
    nextRound = setTimeout(start, LOOP_MS);
  };
  start();

  return () => {
    clearTimeout(nextRound);
    cancelStages?.();
  };
}
