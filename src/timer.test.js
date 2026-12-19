import assert from 'node:assert/strict';
import test from 'node:test';
import { candles, formatMysteryRange, mysteryMinutes } from './candles.js';
import { formatTime, isTimedDuration, light, maxSessionMinutes, minute, phase, remaining, togglePause } from './timer.js';

test('a running candle goes out at its deadline after restoring a session', () => {
  const start = 10_000;
  const original = light(1, start);
  const restored = JSON.parse(JSON.stringify(original));
  assert.equal(phase(restored, start + minute - 1), 'running');
  assert.equal(phase(restored, start + minute), 'complete');
  assert.equal(phase(restored, start + 4 * minute), 'complete');
  assert.equal(formatTime(remaining(restored, start + minute)), '00:00');
});

test('pause preserves time and resume gives the candle a new deadline', () => {
  const paused = togglePause(light(1, 0), 18_400);
  assert.equal(phase(paused, 120_000), 'paused');
  assert.equal(formatTime(remaining(paused, 120_000)), '00:42');
  const resumed = togglePause(paused, 120_000);
  assert.equal(phase(resumed, 161_599), 'running');
  assert.equal(phase(resumed, 161_600), 'complete');
});

test('every candle can draw either endpoint of its own mystery range', () => {
  for (const candle of candles) {
    assert.equal(mysteryMinutes(candle, () => 0), candle.range[0]);
    assert.equal(mysteryMinutes(candle, () => 0.999999), candle.range[1]);
  }
});

test('custom sessions accept 15 hours, display hours, and still end at their deadline', () => {
  assert.equal(isTimedDuration(0), false);
  assert.equal(isTimedDuration(1), true);
  assert.equal(isTimedDuration(maxSessionMinutes), true);
  assert.equal(isTimedDuration(maxSessionMinutes + 1), false);
  const session = light(maxSessionMinutes, 0);
  assert.equal(formatTime(remaining(session, 0)), '15:00:00');
  assert.equal(formatTime(remaining(session, 14 * 60 * minute)), '1:00:00');
  assert.equal(formatTime(remaining(session, 14 * 60 * minute + 1000)), '59:59');
  assert.equal(phase(session, maxSessionMinutes * minute), 'complete');
});

test('the candle shelf displays whole-hour ranges in hours and short ranges in minutes', () => {
  assert.equal(formatMysteryRange([60, 120]), '1–2 hr');
  assert.equal(formatMysteryRange([180, 300]), '3–5 hr');
  assert.equal(formatMysteryRange([600, 900]), '10–15 hr');
  assert.equal(formatMysteryRange([40, 65]), '40–65 min');
});
