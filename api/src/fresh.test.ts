import { describe, expect, it } from 'vitest';
import { IDLE_FOR_MS, MAX_AUTO_REFRESH_PER_DAY, refreshCount, shouldRefresh, STALE_AFTER_MS } from './fresh';

const MIN = 60_000;
const now = Date.UTC(2026, 11, 3, 14, 39); // 21:39 in Bangkok

describe('shouldRefresh', () => {
  const base = { now, seededAt: now - 17 * 60 * MIN, lastActivity: null, refreshedToday: 0 };

  it('refreshes a demo seeded hours ago that nobody has touched', () => {
    expect(shouldRefresh(base)).toBe(true);
  });

  it('leaves fresh data alone', () => {
    expect(shouldRefresh({ ...base, seededAt: now - STALE_AFTER_MS + MIN })).toBe(false);
    expect(shouldRefresh({ ...base, seededAt: now - STALE_AFTER_MS })).toBe(true);
  });

  it('never refreshes while someone is using the demo', () => {
    expect(shouldRefresh({ ...base, lastActivity: now - 2 * MIN })).toBe(false);
    expect(shouldRefresh({ ...base, lastActivity: now - IDLE_FOR_MS + MIN })).toBe(false);
    expect(shouldRefresh({ ...base, lastActivity: now - IDLE_FOR_MS })).toBe(true);
  });

  it('stops after the daily cap', () => {
    expect(shouldRefresh({ ...base, refreshedToday: MAX_AUTO_REFRESH_PER_DAY - 1 })).toBe(true);
    expect(shouldRefresh({ ...base, refreshedToday: MAX_AUTO_REFRESH_PER_DAY })).toBe(false);
  });

  it('does nothing on an empty database (the cron or an admin reset seeds it)', () => {
    expect(shouldRefresh({ ...base, seededAt: null })).toBe(false);
  });
});

describe('refreshCount', () => {
  it('reads today\'s count and starts again on a new day', () => {
    expect(refreshCount('2026-12-03 4', '2026-12-03')).toBe(4);
    expect(refreshCount('2026-12-02 12', '2026-12-03')).toBe(0);
    expect(refreshCount(null, '2026-12-03')).toBe(0);
    expect(refreshCount('garbage', '2026-12-03')).toBe(0);
  });
});
