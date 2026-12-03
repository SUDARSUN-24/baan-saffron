// Keeps the public demo looking like a restaurant mid-service.
// The seed builds a "live floor" relative to the moment it runs (tickets 3, 12 and 17 minutes old,
// a waiter call from a minute ago...). The nightly cron only reseeds at 04:00, so by the evening every
// ticket read "17h 41m" late. A visit now refreshes the data when it has gone stale, but only when
// nobody has used the demo for a while, so a refresh never pulls the rug from under a presenter.

const MIN = 60_000;
export const STALE_AFTER_MS = 45 * MIN;
export const IDLE_FOR_MS = 20 * MIN;
// One reseed writes about 3,000 rows; 12 a day stays far below D1's free 100,000 rows written per day.
export const MAX_AUTO_REFRESH_PER_DAY = 12;

export interface FreshInput {
  now: number;
  seededAt: number | null;
  /** Newest guest or staff action after the seed ran, or null if nobody has done anything since. */
  lastActivity: number | null;
  refreshedToday: number;
}

export function shouldRefresh({ now, seededAt, lastActivity, refreshedToday }: FreshInput): boolean {
  if (seededAt === null) return false;
  if (now - seededAt < STALE_AFTER_MS) return false;
  if (lastActivity !== null && now - lastActivity < IDLE_FOR_MS) return false;
  return refreshedToday < MAX_AUTO_REFRESH_PER_DAY;
}

/** meta 'auto_refresh' holds "<Bangkok date> <count>"; a new date starts again from 0. */
export function refreshCount(stored: string | null | undefined, today: string): number {
  if (!stored) return 0;
  const [day, n] = stored.split(' ');
  return day === today ? Number(n) || 0 : 0;
}
