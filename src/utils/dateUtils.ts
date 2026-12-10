/**
 * Local-timezone date and time helpers.
 * Avoids `toISOString().split('T')[0]`, which rolls over at UTC midnight (05:30 AM IST).
 */

const pad2 = (n: number): string => String(n).padStart(2, '0');

/**
 * Returns YYYY-MM-DD in the user's local timezone.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD local date key into a Date at local noon (safe against DST shifts).
 */
export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

/**
 * Adds (or subtracts) calendar days from a local YYYY-MM-DD key or Date.
 */
export function addDaysLocalKey(days: number, from: Date | string = new Date()): string {
  const base = typeof from === 'string' ? parseLocalDateKey(from) : new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12, 0, 0, 0);
  base.setDate(base.getDate() + days);
  return getLocalDateKey(base);
}

/**
 * Returns yesterday's YYYY-MM-DD in local time.
 */
export function getLocalYesterdayKey(from: Date = new Date()): string {
  return addDaysLocalKey(-1, from);
}

/**
 * Returns current local time formatted as HH:mm.
 */
export function getLocalTimeHHMM(date: Date = new Date()): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/**
 * Converts HH:mm into minutes since local midnight (0..1439).
 */
export function timeToMinutes(hhmm: string): number {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  const hours = Number.isFinite(h) ? h : 0;
  const mins = Number.isFinite(m) ? m : 0;
  return Math.max(0, Math.min(1439, hours * 60 + mins));
}

/**
 * Converts minutes since midnight into HH:mm.
 */
export function minutesToHHMM(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(normalized / 60))}:${pad2(normalized % 60)}`;
}

/**
 * Calculates sleep duration in minutes across midnight (bedtime HH:mm -> wakeTime HH:mm).
 */
export function computeSleepDurationMinutes(bedtimeHHMM: string, wakeTimeHHMM: string): number {
  const bed = timeToMinutes(bedtimeHHMM);
  const wake = timeToMinutes(wakeTimeHHMM);
  return wake >= bed ? wake - bed : 1440 - bed + wake;
}

/**
 * Formats minutes as e.g. "7h 15m" or "45m".
 */
export function formatDurationMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
