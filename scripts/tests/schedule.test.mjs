import { test } from "node:test";
import assert from "node:assert/strict";
import { scheduleLoop } from "../../src/sections/video/schedule.js";
import { LOOP_MS, STAGES, TIMELINE, getBeatTime } from "../../src/sections/video/timing.js";

const cuts = TIMELINE.map(([beat, stage, shot = 0]) => ({ stage, shot, at: getBeatTime(beat) }));

test("each cut is published once at its scheduled time, including subshots and the next loop", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const origin = Date.now();
  const frames = [];
  const stop = scheduleLoop((frame) => frames.push(frame), Date.now);
  let elapsed = 0;

  for (const [index, { stage, shot, at }] of cuts.entries()) {
    const deadline = Math.ceil(at);
    if (deadline > 0) {
      t.mock.timers.tick(deadline - elapsed - 1);
      assert.equal(frames.length, index);
      elapsed = deadline - 1;
    }
    t.mock.timers.tick(deadline - elapsed);
    assert.equal(frames.length, index + 1);
    assert.deepEqual(frames.at(-1), { stage, shot, startAt: origin + at, origin });
    elapsed = deadline;
  }

  t.mock.timers.tick(Math.ceil(LOOP_MS) - elapsed);
  assert.equal(frames.length, cuts.length + 1);
  assert.deepEqual(frames.at(-1), {
    stage: STAGES.hook,
    shot: 0,
    startAt: origin + LOOP_MS,
    origin: origin + LOOP_MS,
  });
  stop();
  stop();
  t.mock.timers.tick(Math.ceil(2 * LOOP_MS));
  assert.equal(frames.length, cuts.length + 1);
});

test("a delayed callback skips expired cuts and keeps the next deadline", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const origin = Date.now();
  const frames = [];
  const stop = scheduleLoop((frame) => frames.push(frame), Date.now);
  t.mock.timers.tick(0);

  const track = cuts.find(({ stage }) => stage === STAGES.track);
  const bridge = cuts.find(({ stage }) => stage === STAGES.bridge);
  const stall = Math.ceil(track.at + 60);
  t.mock.timers.tick(stall);
  assert.equal(frames.length, 2);
  assert.deepEqual(frames.at(-1), {
    stage: STAGES.track,
    shot: 0,
    startAt: origin + track.at,
    origin,
  });
  t.mock.timers.tick(Math.ceil(bridge.at) - stall - 1);
  assert.equal(frames.length, 2);
  t.mock.timers.tick(1);
  assert.equal(frames.length, 3);
  assert.equal(frames.at(-1).stage, STAGES.bridge);
  stop();
});

test("an expired round skips to the current shot of the new round", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const origin = Date.now() + 2 * LOOP_MS;
  const frames = [];
  const stop = scheduleLoop((frame) => frames.push(frame), Date.now);
  t.mock.timers.tick(0);
  t.mock.timers.tick(Math.ceil(2 * LOOP_MS + cuts[1].at + 100));
  assert.deepEqual(frames.slice(1), [
    { stage: STAGES.hook, shot: 1, startAt: origin + cuts[1].at, origin },
  ]);
  stop();
});

test("cancelling before the first cut publishes nothing", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const stop = scheduleLoop(() => assert.fail("a cancelled preview published a cut"), Date.now);
  stop();
  t.mock.timers.tick(Math.ceil(LOOP_MS));
});
