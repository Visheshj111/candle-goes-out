import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeScene } from './scene.js';
import { light, togglePause } from '../src/timer.js';

test('the extension accepts a paused session and copies only fields it uses', () => {
  const session = togglePause(light(900, 10_000), 11_000);
  const result = normalizeScene({ candleId: 'cathedral', mode: 'mystery', session, activity: 'Read' });
  assert.deepEqual(result, { candleId: 'cathedral', mode: 'mystery', session });
});

test('the extension rejects unsupported candles, overlong timers, and malformed pauses', () => {
  assert.equal(normalizeScene({ candleId: '../favicon', mode: 'timed', session: null }), null);
  assert.equal(normalizeScene({ candleId: 'cat', mode: 'timed', session: light(901, 10_000) }), null);
  assert.equal(normalizeScene({ candleId: 'cat', mode: 'timed', session: { ...light(5, 10_000), pausedRemaining: -1 } }), null);
});
