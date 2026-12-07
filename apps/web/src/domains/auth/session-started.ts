const SESSION_STARTED_KEY = "sandbox_session_started_at";

export function readSessionStartedAt(): number | null {
  try {
    const raw = localStorage.getItem(SESSION_STARTED_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function markSessionStarted(at = Date.now()): number {
  try {
    localStorage.setItem(SESSION_STARTED_KEY, String(at));
  } catch {
    // ignore
  }
  return at;
}

export function ensureSessionStartedAt(): number {
  const existing = readSessionStartedAt();
  if (existing) return existing;
  return markSessionStarted();
}

export function clearSessionStartedAt() {
  try {
    localStorage.removeItem(SESSION_STARTED_KEY);
  } catch {
    // ignore
  }
}

export function getSessionDurationParts(startedAt: number, now = Date.now()) {
  const elapsedMs = Math.max(0, now - startedAt);
  const totalMinutes = Math.floor(elapsedMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return { hours, minutes };
}

export function formatSessionDuration(
  startedAt: number,
  now = Date.now()
): string {
  const { hours, minutes } = getSessionDurationParts(startedAt, now);
  return `会话 ${hours} 小时 ${minutes} 分`;
}
