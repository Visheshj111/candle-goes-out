export const minute = 60_000;
export const minutesPerHour = 60;
export const maxSessionMinutes = 15 * minutesPerHour;

export function isTimedDuration(minutes) {
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= maxSessionMinutes;
}

export function light(minutes, now = Date.now()) {
  const total = minutes * minute;
  return { total, endsAt: now + total, pausedRemaining: null };
}

export function remaining(session, now = Date.now()) {
  const value = session.pausedRemaining ?? session.endsAt - now;
  return Math.max(0, Math.min(session.total, value));
}

export function phase(session, now = Date.now()) {
  if (!session) return 'idle';
  if (!remaining(session, now)) return 'complete';
  return session.pausedRemaining === null ? 'running' : 'paused';
}

export function togglePause(session, now = Date.now()) {
  const current = phase(session, now);
  if (current === 'running') return { ...session, pausedRemaining: remaining(session, now) };
  if (current === 'paused') return { ...session, endsAt: now + session.pausedRemaining, pausedRemaining: null };
  return session;
}

export function candleWax(candle, mode, session, currentPhase, now = Date.now()) {
  if (!session || candle.container) return 1;
  if (currentPhase === 'complete') return 0.69;
  const spent = session.total - remaining(session, now);
  const maxBurn = mode === 'mystery' ? candle.range[1] * minute : session.total;
  return 1 - Math.min(1, spent / maxBurn) * 0.27;
}

export function formatTime(milliseconds) {
  const seconds = Math.ceil(milliseconds / 1000);
  const wholeMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(wholeMinutes / minutesPerHour);
  const clock = [wholeMinutes % minutesPerHour, seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
  return hours ? `${hours}:${clock}` : clock;
}
