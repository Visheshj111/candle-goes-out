export const minute = 60_000;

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

export function formatTime(milliseconds) {
  const seconds = Math.ceil(milliseconds / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
