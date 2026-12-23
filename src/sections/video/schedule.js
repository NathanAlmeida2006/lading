import { LOOP_MS, TIMELINE, getBeatTime } from "./timing.js";

const CUTS = TIMELINE.map(([beat, stage, shot = 0]) => ({ at: getBeatTime(beat), stage, shot }));

/** @typedef {{stage: number, shot: number, startAt: number, origin: number}} PreviewFrame */

/**
 * Usa um timer para o próximo corte. Se a thread atrasar, exibe o corte válido naquele instante.
 * @param {(frame: PreviewFrame) => void} onCut - Recebe o quadro atual e seu relógio.
 * @param {() => number} [now] - Relógio injetável para os testes.
 * @returns {() => void} Cancela a reprodução.
 */
export function scheduleLoop(onCut, now = () => performance.now()) {
  const openedAt = now();
  let lastCut = -1;
  let lastOrigin = -Infinity;
  let timer = setTimeout(play, 0);

  function play() {
    const sinceOpen = now() - openedAt;
    const loopStart = Math.floor(sinceOpen / LOOP_MS) * LOOP_MS;
    const origin = openedAt + loopStart;
    const elapsed = sinceOpen - loopStart;
    const index = Math.max(
      0,
      CUTS.findLastIndex(({ at }) => at <= elapsed),
    );
    const nextAt = CUTS[index + 1]?.at ?? LOOP_MS;
    timer = setTimeout(play, Math.ceil(nextAt - elapsed));
    if (index === lastCut && origin === lastOrigin) return;

    lastCut = index;
    lastOrigin = origin;
    const { stage, shot, at } = CUTS[index];
    onCut({ stage, shot, startAt: origin + at, origin });
  }

  return () => clearTimeout(timer);
}
