const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'] as const;

/**
 * Formats non-negative integer amounts for the HUD.
 * Never rounds up: the player should not see more gold than they own.
 */
export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }

  const safe = Math.max(0, Math.floor(value));
  if (safe < 1000) {
    return String(safe);
  }

  let tier = 0;
  let scaled = safe;
  while (scaled >= 1000 && tier < SUFFIXES.length - 1) {
    scaled /= 1000;
    tier += 1;
  }

  const truncated = Math.floor(scaled * 10) / 10;
  const text = Number.isInteger(truncated) ? String(truncated) : truncated.toFixed(1);
  return `${text}${SUFFIXES[tier]}`;
}

/** Formats seconds as a short human-readable duration (Russian short forms). */
export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return '0с';
  }

  const seconds = Math.floor(totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;

  if (hours > 0) {
    return minutes > 0 ? `${hours}ч ${minutes}м` : `${hours}ч`;
  }
  if (minutes > 0) {
    return rest > 0 ? `${minutes}м ${rest}с` : `${minutes}м`;
  }
  return `${rest}с`;
}
