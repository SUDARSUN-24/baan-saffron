import type { CouponKind, L10n } from './types';

export const RESTAURANT = {
  name: 'Baan Saffron',
  nameTh: 'บ้านแซฟฟรอน',
  tagline: { en: 'Thai–Indian kitchen · Bangkok', th: 'ครัวไทย–อินเดีย · กรุงเทพฯ' },
  address: { en: '88 Soi Saffron, Sukhumvit, Bangkok 10110 (fictional)', th: '88 ซอยแซฟฟรอน สุขุมวิท กรุงเทพฯ 10110 (สมมติ)' },
  taxId: '0-0000-00000-00-0 (demo)',
};

export const TABLE_IDS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10'] as const;

export const WIFI = { ssid: 'BaanSaffron_Guest', password: 'masala-mango-88' };

/** Kitchen ticket timer thresholds (minutes since the order was placed) */
export const KITCHEN_WARN_MIN = 10;
export const KITCHEN_LATE_MIN = 15;
/** Orders with at least this many portions get the "Large order" tag */
export const LARGE_ORDER_QTY = 6;

/** 1 point per this many baht ordered */
export const BAHT_PER_POINT = 10;
export const REDEEM_POINTS = 50;
export const REDEEM_VALUE = 50;

export const TIP_PRESETS = [0, 5, 10] as const;
export const MAX_SPLIT_PEOPLE = 8;
export const MAX_LINES_PER_ORDER = 20;
export const MAX_QTY_PER_LINE = 20;

export const POLL_MS = 3000;
export const PROMPTPAY_COUNTDOWN_S = 300;

/** Bangkok is UTC+7 all year (no DST) */
export const TZ_OFFSET_MS = 7 * 60 * 60 * 1000;

export interface SpinPrize { id: string; label: L10n; kind: CouponKind | 'points'; value: number; weight: number; color: string }
export const SPIN_PRIZES: SpinPrize[] = [
  { id: 'drink', label: { en: 'Free drink', th: 'เครื่องดื่มฟรี' }, kind: 'free_drink', value: 110, weight: 26, color: '#E8A33D' },
  { id: 'pct10', label: { en: '10% off', th: 'ลด 10%' }, kind: 'percent', value: 10, weight: 18, color: '#B4432F' },
  { id: 'dessert', label: { en: 'Free dessert', th: 'ของหวานฟรี' }, kind: 'free_dessert', value: 150, weight: 14, color: '#7A8B3E' },
  { id: 'baht50', label: { en: '฿50 off', th: 'ลด ฿50' }, kind: 'amount', value: 50, weight: 18, color: '#D9672E' },
  { id: 'points', label: { en: '+30 points', th: '+30 แต้ม' }, kind: 'points', value: 30, weight: 14, color: '#5C3A2E' },
  { id: 'pct5', label: { en: '5% off', th: 'ลด 5%' }, kind: 'percent', value: 5, weight: 10, color: '#C98B2B' },
];

export const DEMO_PINS = { kitchen: '1111', staff: '2222', admin: '9999' } as const;
export type Role = keyof typeof DEMO_PINS;

export const TEST_CARD = '4242424242424242';
export const DECLINE_CARD = '4000000000000002';

export function bkkDayStart(ms: number): number {
  const local = ms + TZ_OFFSET_MS;
  return local - (local % 86_400_000) - TZ_OFFSET_MS;
}
export function bkkHour(ms: number): number {
  return new Date(ms + TZ_OFFSET_MS).getUTCHours();
}
export function bkkDateLabel(ms: number): string {
  return new Date(ms + TZ_OFFSET_MS).toISOString().slice(0, 10);
}
