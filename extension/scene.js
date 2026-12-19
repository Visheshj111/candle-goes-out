import { candles } from '../src/candles.js';
import { isTimedDuration, minute } from '../src/timer.js';

export function normalizeScene(value) {
  const candle = candles.find(({ id }) => id === value?.candleId);
  if (!candle || !['timed', 'mystery'].includes(value.mode)) return null;
  if (value.session === null) return { candleId: candle.id, mode: value.mode, session: null };
  if (!value.session) return null;

  const { total, endsAt, pausedRemaining } = value.session;
  if (!isTimedDuration(total / minute) || !Number.isSafeInteger(endsAt) || endsAt <= 0) return null;
  if (pausedRemaining !== null && (!Number.isSafeInteger(pausedRemaining) || pausedRemaining < 0 || pausedRemaining > total)) return null;
  return { candleId: candle.id, mode: value.mode, session: { total, endsAt, pausedRemaining } };
}
