import { useState } from 'react';
import { Link } from 'react-router';
import { DEMO_PINS, TABLE_IDS } from '../../../shared/config';
import { useLang } from '../lib/i18n';
import { cx } from '../lib/format';
import { savePin } from '../components/PinGate';
import { LangToggle, Logo } from '../components/ui';

/**
 * Presentation view: the guest phone and a staff screen side by side in one tab.
 * Both are real pages in iframes (same origin), so they talk to the live API like separate devices would.
 */
export default function DemoSplit() {
  const { lang } = useLang();
  const tx = (en: string, th: string) => (lang === 'th' ? th : en);
  const [table, setTable] = useState('T3');
  const [right, setRight] = useState<'kitchen' | 'staff' | 'admin'>('kitchen');
  // Unlock the staff screens for this tab (sessionStorage is shared with same-origin iframes). PINs are public demo PINs.
  savePin('kitchen', DEMO_PINS.kitchen);
  savePin('staff', DEMO_PINS.staff);
  savePin('admin', DEMO_PINS.admin);

  return (
    <div className="flex h-dvh flex-col bg-[#1d1511]">
      <header className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-cream">
        <Link to="/" className="flex items-center gap-2"><Logo size={28} /><span className="font-display text-lg font-semibold">{tx('Live demo', 'เดโมสด')}</span></Link>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-cream/70">{tx('Guest', 'ลูกค้า')}
          <select value={table} onChange={(e) => setTable(e.target.value)} className="rounded-full bg-white/10 px-2 py-1 text-cream">
            {TABLE_IDS.map((t) => <option key={t} value={t} className="text-ink">{t}</option>)}
          </select>
        </label>
        <div role="radiogroup" className="flex rounded-full bg-white/10 p-0.5 text-xs font-bold">
          {(['kitchen', 'staff', 'admin'] as const).map((r) => (
            <button key={r} role="radio" aria-checked={right === r} onClick={() => setRight(r)}
              className={cx('rounded-full px-3 py-1', right === r ? 'bg-cream text-ink' : 'text-cream/70')}>
              {{ kitchen: tx('Kitchen', 'ครัว'), staff: tx('Waiter', 'พนักงาน'), admin: tx('Owner', 'เจ้าของ') }[r]}
            </button>
          ))}
        </div>
        <p className="hidden text-xs text-cream/60 xl:block">{tx('Place an order on the phone → watch it land on the right. Turn on 🔔 Sound in the kitchen.', 'สั่งอาหารในมือถือ → ดูออเดอร์ขึ้นทางขวา เปิด 🔔 เสียง ที่จอครัว')}</p>
        <div className="ml-auto"><LangToggle dark /></div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 pt-0 md:flex-row">
        <div className="flex shrink-0 justify-center md:items-center">
          <div className="flex h-[70dvh] w-[390px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-[2.6rem] border-[10px] border-black bg-black shadow-2xl md:h-[min(820px,calc(100dvh-5rem))]">
            {/* Status bar with the notch, so it never covers the page (iframes get no safe-area inset). */}
            <div className="flex h-7 shrink-0 items-center justify-center" aria-hidden><div className="h-5 w-24 rounded-full bg-[#1a1a1a]" /></div>
            <iframe key={table} title={tx('Guest phone', 'มือถือลูกค้า')} src={`/t/${table}`} className="min-h-0 w-full flex-1 rounded-b-[2rem] bg-cream" />
          </div>
        </div>
        <iframe key={right} title={right} src={`/${right}`} className="min-h-[60dvh] flex-1 rounded-2xl bg-kds-bg md:min-h-0" />
      </div>
    </div>
  );
}
