import type { Lang, SelectedOption } from '../../../shared/types';
import { TZ_OFFSET_MS } from '../../../shared/config';

export const baht = (n: number) => `฿${Math.round(n).toLocaleString('en-US')}`;

/** Time in Bangkok, whatever the viewer's timezone. */
export function clock(ms: number, withSeconds = false) {
  const d = new Date(ms + TZ_OFFSET_MS);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  return withSeconds ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`;
}

export function dateLong(ms: number, lang: Lang) {
  return new Date(ms).toLocaleString(lang === 'th' ? 'th-TH' : 'en-GB', {
    timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function elapsed(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  if (m >= 60) return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function ago(ms: number, now: number, lang: Lang) {
  const m = Math.max(0, Math.round((now - ms) / 60000));
  if (m < 1) return lang === 'th' ? 'เมื่อสักครู่' : 'just now';
  if (m < 60) return lang === 'th' ? `${m} นาทีที่แล้ว` : `${m} min ago`;
  const h = Math.floor(m / 60);
  return lang === 'th' ? `${h} ชม. ${m % 60} นาที` : `${h}h ${m % 60}m ago`;
}

export function optionSummary(opts: SelectedOption[], lang: Lang) {
  return opts.map((o) => o.name[lang] || o.name.en).join(' · ');
}

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
