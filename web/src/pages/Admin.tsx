import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle, ArrowUpRight, Armchair, BarChart3, BookOpen, Check, ConciergeBell, Eye, EyeOff, Flame, Heart, Leaf, Lightbulb, Lock, Pencil, Printer, QrCode,
  Receipt, RotateCcw, Search, Star, Timer, UtensilsCrossed, Wallet, X, type LucideIcon,
} from 'lucide-react';
import { TABLE_IDS } from '../../../shared/config';
import type { Category, L10n, MenuItem, PayMethod, StatsView } from '../lib/types-extra';
import { ApiError, endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { useLive } from '../lib/realtime';
import { baht, clock, cx, ago } from '../lib/format';
import { PinGate, usePin } from '../components/PinGate';
import { CountUp, Empty, FoodArt, LangToggle, LiveBadge, Logo, QR, Sheet, Spicy, Spinner, useToast } from '../components/ui';

export default function Admin() {
  return <PinGate role="admin"><AdminScreen /></PinGate>;
}

/** Chart colours, validated with the dataviz palette checker on the paper surface (#fffaf2): all checks pass. */
const SERIES = '#b87512';
const METHOD_COLOR: Record<PayMethod, string> = { promptpay: '#3f6fb0', card: '#b87512' };
const METHOD_LABEL: Record<PayMethod, L10n> = { promptpay: { en: 'PromptPay QR', th: 'พร้อมเพย์ QR' }, card: { en: 'Card', th: 'บัตร' } };

type Tab = 'overview' | 'menu' | 'qr';

/** Two-language text for owner-only screens, kept next to where it is used. */
function useTx() {
  const { lang } = useLang();
  return (en: string, th: string) => (lang === 'th' ? th : en);
}

function AdminScreen() {
  const tx = useTx();
  const { pin, lock, onAuthError } = usePin();
  const qc = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('overview');
  const [range, setRange] = useState<'today' | '7d'>('today');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const mode = useLive(['admin'], () => {
    void qc.invalidateQueries({ queryKey: ['stats'] });
    void qc.invalidateQueries({ queryKey: ['admin-menu'] });
  });

  const reset = async () => {
    setResetting(true);
    try {
      await endpoints.resetDemo(pin);
      toast(tx('Demo data reset', 'รีเซ็ตข้อมูลสาธิตแล้ว'));
      await qc.invalidateQueries();
    } catch (e) { if (!onAuthError(e)) toast(e instanceof Error ? e.message : 'Error', 'error'); }
    finally { setResetting(false); setConfirmReset(false); }
  };

  const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
    { id: 'overview', label: tx('Overview', 'ภาพรวม'), icon: BarChart3 },
    { id: 'menu', label: tx('Menu', 'เมนู'), icon: BookOpen },
    { id: 'qr', label: tx('Table QR codes', 'QR โต๊ะ'), icon: QrCode },
  ];

  return (
    <div className="paper min-h-dvh">
      <header className="no-print sticky top-0 z-20 bg-paper/80 backdrop-blur-xl after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-gradient-to-r after:from-saffron after:via-chili after:to-lotus after:opacity-70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2"><Logo size={30} /><span className="font-display text-xl font-semibold">{tx('Owner', 'เจ้าของร้าน')}</span></Link>
          <LiveBadge mode={mode} />
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => setConfirmReset(true)} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line px-4 text-sm font-bold text-cocoa hover:bg-sand"><RotateCcw className="size-4" aria-hidden /> {tx('Reset demo', 'รีเซ็ตเดโม')}</button>
            <LangToggle />
            <button onClick={lock} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line px-4 text-sm font-bold text-cocoa hover:bg-sand"><Lock className="size-4" aria-hidden /> {tx('Lock', 'ล็อก')}</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 no-scrollbar" aria-label="Sections">
          {TABS.map((x) => (
            <button key={x.id} onClick={() => setTab(x.id)} aria-current={tab === x.id ? 'page' : undefined}
              className={cx('inline-flex items-center gap-1.5 border-b-[3px] px-3 py-2.5 text-sm font-bold whitespace-nowrap transition', tab === x.id ? 'border-chili text-ink' : 'border-transparent text-muted hover:text-cocoa')}>
              <x.icon className={cx('size-4', tab === x.id && 'text-chili')} aria-hidden /> {x.label}
            </button>
          ))}
        </nav>
      </header>

      <main key={tab} className="mx-auto max-w-6xl p-4 pb-16 animate-[fade-up_.45s_ease-out]">
        {tab === 'overview' && <Overview range={range} setRange={setRange} />}
        {tab === 'menu' && <MenuManager />}
        {tab === 'qr' && <QrCodes />}
      </main>

      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)} title={tx('Reset demo data?', 'รีเซ็ตข้อมูลสาธิต?')}>
        <p className="text-sm text-cocoa">{tx(
          'Reseeds the database: a fresh week of sales history, a few busy tables, and the original menu. Everything placed since is wiped for every viewer.',
          'สร้างข้อมูลใหม่ทั้งหมด: ประวัติยอดขาย 1 สัปดาห์ โต๊ะที่มีลูกค้า และเมนูเริ่มต้น ข้อมูลที่สร้างหลังจากนั้นจะถูกลบสำหรับทุกคน',
        )}</p>
        <div className="mt-5 flex gap-2">
          <button className="btn btn-ghost flex-1" onClick={() => setConfirmReset(false)}>{tx('Cancel', 'ยกเลิก')}</button>
          <button className="btn btn-primary flex-1" disabled={resetting} onClick={reset}>{resetting ? <Spinner /> : <RotateCcw className="size-4" aria-hidden />} {tx('Reset', 'รีเซ็ต')}</button>
        </div>
      </Sheet>
    </div>
  );
}

// ── Overview ─────────────────────────────────────────────────────────────────
function Overview({ range, setRange }: { range: 'today' | '7d'; setRange: (r: 'today' | '7d') => void }) {
  const tx = useTx();
  const { L } = useLang();
  const { pin, onAuthError } = usePin();
  const q = useQuery({ queryKey: ['stats', range], queryFn: () => endpoints.stats(pin, range) });
  useEffect(() => { if (q.error) onAuthError(q.error); }, [q.error, onAuthError]);
  const s = q.data;
  const [tableView, setTableView] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-semibold">{range === 'today' ? tx('Today', 'วันนี้') : tx('Last 7 days', '7 วันที่ผ่านมา')}</h1>
        <div role="radiogroup" aria-label={tx('Date range', 'ช่วงเวลา')} className="ml-auto flex gap-1.5">
          {(['today', '7d'] as const).map((r) => (
            <button key={r} role="radio" aria-checked={range === r} className="chip" onClick={() => setRange(r)}>
              {r === 'today' ? tx('Today', 'วันนี้') : tx('7 days', '7 วัน')}
            </button>
          ))}
        </div>
      </div>

      {!s ? (q.error ? <Empty icon={<AlertTriangle />} title={q.error instanceof ApiError ? q.error.message : 'Error'} /> : <div className="grid place-items-center py-24 text-saffron-deep"><Spinner className="size-10" /></div>) : (
        <>
          <div className="flex flex-wrap gap-2 text-sm font-semibold text-cocoa">
            <LivePill icon={Armchair} label={tx('Tables seated', 'โต๊ะที่มีลูกค้า')} value={`${s.live.openTables}/${TABLE_IDS.length}`} />
            <LivePill icon={Flame} label={tx('Orders in kitchen', 'ออเดอร์ในครัว')} value={s.live.activeOrders} />
            <LivePill icon={ConciergeBell} label={tx('Open waiter calls', 'การเรียกพนักงาน')} value={s.live.openCalls} alert={s.live.openCalls > 0} />
          </div>

          <div className="stagger grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            <Stat i={0} icon={Wallet} accent="from-chili to-lotus" label={tx('Sales', 'ยอดขาย')} value={<CountUp value={s.sales} format={baht} />} sub={tx(`${s.bills} paid bills`, `${s.bills} บิลที่ชำระ`)} big />
            <Stat i={1} icon={Receipt} accent="from-saffron to-chili" label={tx('Orders', 'ออเดอร์')} value={<CountUp value={s.orders} />} sub={tx('sent to kitchen', 'ส่งเข้าครัว')} />
            <Stat i={2} icon={UtensilsCrossed} accent="from-turmeric to-saffron" label={tx('Avg bill', 'ยอดเฉลี่ยต่อบิล')} value={<CountUp value={s.avgOrderValue} format={baht} />} sub={tx('before tips', 'ไม่รวมทิป')} />
            <Stat i={3} icon={Timer} accent="from-teal to-leaf" label={tx('Avg prep time', 'เวลาเตรียมเฉลี่ย')} value={s.avgPrepMin == null ? '—' : <><CountUp value={s.avgPrepMin} format={(n) => n.toFixed(1)} /> {tx('min', 'นาที')}</>} sub={tx('order → ready', 'สั่ง → พร้อม')} />
            <Stat i={4} icon={Heart} accent="from-lotus to-plum" label={tx('Tips', 'ทิป')} value={<CountUp value={s.tips} format={baht} />} sub={tx(`${baht(s.discounts)} in rewards`, `ส่วนลดรางวัล ${baht(s.discounts)}`)} />
            <Stat i={5} icon={Star} accent="from-mango to-turmeric" label={tx('Rating', 'คะแนนรีวิว')} value={s.rating.avg == null ? '—' : <><CountUp value={s.rating.avg} format={(n) => n.toFixed(1)} /> ★</>} sub={tx(`${s.rating.count} reviews`, `${s.rating.count} รีวิว`)} />
          </div>

          <section className="card p-4 sm:p-5">
            <div className="mb-1 flex flex-wrap items-baseline gap-x-3">
              <h2 className="font-display text-xl font-semibold">{range === 'today' ? tx('Sales by hour', 'ยอดขายรายชั่วโมง') : tx('Sales by day', 'ยอดขายรายวัน')}</h2>
              <p className="text-xs text-muted">{tx('Paid bills, excluding tips · Bangkok time', 'บิลที่ชำระแล้ว ไม่รวมทิป · เวลากรุงเทพฯ')}</p>
              <button className="ml-auto min-h-10 rounded-full border-2 border-line px-4 text-sm font-bold text-cocoa hover:bg-sand" onClick={() => setTableView((v) => !v)}>
                {tableView ? tx('Show chart', 'แสดงกราฟ') : tx('Show as table', 'แสดงเป็นตาราง')}
              </button>
            </div>
            <SalesChart s={s} tableView={tableView} />
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
            <section className="card p-4 sm:p-5">
              <h2 className="font-display text-xl font-semibold">{tx('Top items', 'เมนูขายดี')}</h2>
              <p className="mb-3 text-xs text-muted">{tx('Portions ordered', 'จำนวนที่สั่ง')}</p>
              {!s.topItems.length ? <p className="py-8 text-center text-sm text-muted">{tx('No orders yet', 'ยังไม่มีออเดอร์')}</p> : (
                <ul className="space-y-2.5">
                  {s.topItems.map((it) => {
                    const max = s.topItems[0].qty || 1;
                    return (
                      <li key={it.itemId} className="group grid grid-cols-[minmax(7rem,11rem)_1fr] items-center gap-3 text-sm" title={`${L(it.name)}: ${it.qty} · ${baht(it.revenue)}`}>
                        <span className="truncate font-semibold">{L(it.name)}</span>
                        <span className="flex items-center gap-2">
                          <span className="h-5 origin-left rounded-r-[4px] transition-opacity group-hover:opacity-80" style={{ width: `${Math.max(3, (it.qty / max) * 78)}%`, background: SERIES, animation: `grow-x .9s cubic-bezier(.2,.8,.2,1) ${s.topItems.indexOf(it) * 80}ms both` }} />
                          <span className="text-xs font-bold whitespace-nowrap tabular">{it.qty} <span className="font-medium text-muted">· {baht(it.revenue)}</span></span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="card p-4 sm:p-5">
              <h2 className="font-display text-xl font-semibold">{tx('Payment methods', 'วิธีชำระเงิน')}</h2>
              <p className="mb-4 text-xs text-muted">{tx('Share of amount paid (mock payments)', 'สัดส่วนยอดที่ชำระ (การชำระเงินจำลอง)')}</p>
              <MethodSplit methods={s.methods} />
            </section>
          </div>

          <section className="card p-4 sm:p-5">
            <h2 className="mb-3 font-display text-xl font-semibold">{tx('Latest reviews', 'รีวิวล่าสุด')}</h2>
            {!s.rating.latest.length ? <p className="py-6 text-center text-sm text-muted">{tx('No reviews yet', 'ยังไม่มีรีวิว')}</p> : (
              <ul className="grid gap-3 md:grid-cols-2">
                {s.rating.latest.map((r) => (
                  <li key={r.id} className="rounded-2xl bg-sand/50 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-saffron-deep" aria-label={`${r.rating} of 5`}>{'★'.repeat(r.rating)}<span className="text-line">{'★'.repeat(5 - r.rating)}</span></span>
                      <span className="text-xs text-muted">{r.tableId} · {clock(r.createdAt)}</span>
                    </div>
                    {r.comment && <p className="mt-1 text-sm text-cocoa">“{r.comment}”</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function LivePill({ icon: I, label, value, alert = false }: { icon: LucideIcon; label: string; value: ReactNode; alert?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-2 rounded-full px-3 py-1.5', alert ? 'bg-chili/10 text-chili-deep ring-1 ring-chili/40' : 'bg-paper ring-1 ring-line')}>
      <I className="size-4" aria-hidden />{label} <b className="tabular text-ink">{value}</b>
    </span>
  );
}

function Stat({ label, value, sub, big = false, icon: I, accent, i }: { label: string; value: ReactNode; sub?: string; big?: boolean; icon: LucideIcon; accent: string; i: number }) {
  return (
    <div style={{ ['--i' as string]: i }} className={cx('card lift relative overflow-hidden p-4', big && 'col-span-2 md:col-span-1')}>
      <span className={cx('absolute inset-x-0 top-0 h-1 bg-gradient-to-r', accent)} />
      <span className={cx('absolute top-3.5 right-3.5 grid size-9 place-items-center rounded-xl bg-gradient-to-br text-white shadow-[0_6px_14px_-6px_rgba(42,26,18,.5)]', accent)} aria-hidden><I className="size-[1.1rem]" strokeWidth={2.25} /></span>
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-1 font-display text-[1.7rem] leading-tight font-semibold tabular">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

const compact = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000)}K` : n.toLocaleString('en-US'));
function niceMax(v: number) {
  if (v <= 0) return 1000;
  const p = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * p >= v / 4)! * p;
  return Math.ceil(v / step) * step;
}

function SalesChart({ s, tableView }: { s: StatsView; tableView: boolean }) {
  const tx = useTx();
  const { lang } = useLang();
  const [hover, setHover] = useState<number | null>(null);
  const bars = useMemo(() => {
    if (s.range === '7d') {
      return s.daily.map((d) => {
        const date = new Date(`${d.day}T12:00:00Z`);
        return {
          key: d.day,
          label: date.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { weekday: 'short', timeZone: 'UTC' }),
          full: date.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' }),
          value: d.sales,
        };
      });
    }
    const withSales = s.hourly.filter((h) => h.sales > 0).map((h) => h.hour);
    const from = Math.min(11, ...withSales);
    const to = Math.max(22, ...withSales);
    return s.hourly.filter((h) => h.hour >= from && h.hour <= to).map((h) => ({
      key: String(h.hour), label: String(h.hour).padStart(2, '0'), full: `${String(h.hour).padStart(2, '0')}:00–${String(h.hour + 1).padStart(2, '0')}:00`, value: h.sales,
    }));
  }, [s, lang]);
  const max = niceMax(Math.max(...bars.map((b) => b.value)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  const peak = bars.reduce((a, b, i) => (b.value > bars[a].value ? i : a), 0);

  if (tableView) {
    return (
      <table className="mt-3 w-full text-sm">
        <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-1.5 font-semibold">{s.range === '7d' ? tx('Day', 'วัน') : tx('Hour', 'ชั่วโมง')}</th><th className="py-1.5 text-right font-semibold">{tx('Sales', 'ยอดขาย')}</th></tr></thead>
        <tbody>{bars.map((b) => <tr key={b.key} className="border-b border-line/60"><td className="py-1.5">{b.full}</td><td className="py-1.5 text-right tabular">{baht(b.value)}</td></tr>)}</tbody>
      </table>
    );
  }

  return (
    <div className="relative mt-4 grid grid-cols-[2.6rem_1fr] gap-2">
      <div className="relative h-56 text-right text-xs text-muted tabular" aria-hidden>
        {ticks.map((t) => <span key={t} className="absolute right-0" style={{ bottom: `${(t / max) * 100}%`, transform: 'translateY(50%)' }}>{compact(t)}</span>)}
      </div>
      <div>
        <div className="relative h-56">
          {ticks.map((t) => <div key={t} className="absolute inset-x-0 border-t border-line/70" style={{ bottom: `${(t / max) * 100}%` }} />)}
          <div className="absolute inset-0 flex items-end" role="list" aria-label={tx('Sales chart', 'กราฟยอดขาย')}>
            {bars.map((b, i) => (
              <div key={b.key} role="listitem" tabIndex={0} aria-label={`${b.full}: ${baht(b.value)}`}
                className="relative flex h-full flex-1 cursor-default items-end justify-center outline-none"
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
                {hover === i && <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-cocoa/25" />}
                <div className="relative w-[62%] max-w-6 origin-bottom rounded-t-[4px] transition-opacity" style={{ height: `${(b.value / max) * 100}%`, minHeight: b.value ? 2 : 0, background: SERIES, opacity: hover == null || hover === i ? 1 : 0.55, animation: `grow-y .8s cubic-bezier(.2,.8,.2,1) ${i * 35}ms both` }}>
                  {i === peak && b.value > 0 && hover == null && (
                    <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-bold whitespace-nowrap text-ink tabular">{compact(b.value)}</span>
                  )}
                </div>
                {hover === i && (
                  <div className="pointer-events-none absolute bottom-full z-10 mb-1 rounded-xl bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-cream shadow-lift"
                    style={i > bars.length * 0.7 ? { right: 0 } : i < bars.length * 0.3 ? { left: 0 } : { left: '50%', transform: 'translateX(-50%)' }}>
                    <span className="block text-cream/70">{b.full}</span>
                    <b className="tabular">{baht(b.value)}</b>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-1.5 flex text-xs text-muted" aria-hidden>
          {bars.map((b, i) => <span key={b.key} className={cx('flex-1 text-center', s.range === 'today' && bars.length > 10 && i % 2 === 1 && 'invisible sm:visible')}>{b.label}</span>)}
        </div>
      </div>
    </div>
  );
}

function MethodSplit({ methods }: { methods: StatsView['methods'] }) {
  const tx = useTx();
  const { L } = useLang();
  const total = methods.reduce((a, m) => a + m.amount, 0);
  const rows = (['promptpay', 'card'] as PayMethod[]).map((m) => methods.find((x) => x.method === m) ?? { method: m, count: 0, amount: 0 });
  if (!total) return <p className="py-8 text-center text-sm text-muted">{tx('No payments yet', 'ยังไม่มีการชำระเงิน')}</p>;
  return (
    <div>
      <div className="flex h-7 gap-[2px] overflow-hidden rounded-[4px]" role="img" aria-label={rows.map((r) => `${L(METHOD_LABEL[r.method])} ${Math.round((r.amount / total) * 100)}%`).join(', ')}>
        {rows.filter((r) => r.amount > 0).map((r) => (
          <div key={r.method} title={`${L(METHOD_LABEL[r.method])}: ${baht(r.amount)}`} style={{ width: `${(r.amount / total) * 100}%`, background: METHOD_COLOR[r.method] }} />
        ))}
      </div>
      <table className="mt-4 w-full text-sm">
        <thead><tr className="text-left text-xs text-muted"><th className="pb-1.5 font-semibold">{tx('Method', 'วิธี')}</th><th className="pb-1.5 text-right font-semibold">{tx('Payments', 'ครั้ง')}</th><th className="pb-1.5 text-right font-semibold">{tx('Amount', 'ยอด')}</th><th className="pb-1.5 text-right font-semibold">%</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.method} className="border-t border-line/70">
              <td className="py-2"><span className="flex items-center gap-2 font-semibold"><span className="size-3 rounded-[3px]" style={{ background: METHOD_COLOR[r.method] }} />{L(METHOD_LABEL[r.method])}</span></td>
              <td className="py-2 text-right tabular">{r.count}</td>
              <td className="py-2 text-right tabular">{baht(r.amount)}</td>
              <td className="py-2 text-right font-bold tabular">{Math.round((r.amount / total) * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Menu management ─────────────────────────────────────────────────────────
function MenuManager() {
  const tx = useTx();
  const { L } = useLang();
  const { pin, onAuthError } = usePin();
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['admin-menu'], queryFn: () => endpoints.adminMenu(pin) });
  useEffect(() => { if (q.error) onAuthError(q.error); }, [q.error, onAuthError]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<MenuItem | 'new' | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const patch = async (item: MenuItem, body: Partial<MenuItem>, msg?: string) => {
    setBusy(item.id);
    // Optimistic: flip the toggle immediately, roll back on error.
    qc.setQueryData(['admin-menu'], (d: typeof q.data) => d && { ...d, items: d.items.map((x) => (x.id === item.id ? { ...x, ...body } : x)) });
    try {
      await endpoints.updateItem(pin, item.id, body);
      if (msg) toast(msg);
    } catch (e) {
      if (!onAuthError(e)) toast(e instanceof Error ? e.message : 'Error', 'error');
    } finally {
      setBusy(null);
      void qc.invalidateQueries({ queryKey: ['admin-menu'] });
      void qc.invalidateQueries({ queryKey: ['menu'] });
    }
  };

  if (!q.data) return <div className="grid place-items-center py-24 text-saffron-deep"><Spinner className="size-10" /></div>;
  const { categories, items } = q.data;
  const needle = search.trim().toLowerCase();
  const match = (i: MenuItem) => !needle || `${i.name.en} ${i.name.th}`.toLowerCase().includes(needle);
  const groups: { id: string; title: string; items: MenuItem[] }[] = [
    ...categories.map((c) => ({ id: c.id, title: `${c.emoji} ${L(c.name)}`, items: items.filter((i) => i.kind === 'item' && i.categoryId === c.id && match(i)) })),
    { id: 'combos', title: tx('Combo deals', 'เซ็ตคอมโบ'), items: items.filter((i) => i.kind === 'combo' && match(i)) },
  ].filter((g) => g.items.length);
  const soldOut = items.filter((i) => !i.available).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-semibold">{tx('Menu', 'เมนู')}</h1>
        <span className="text-sm text-muted">{items.length} {tx('items', 'รายการ')} · {soldOut} {tx('sold out', 'หมด')}</span>
        <div className="ml-auto flex w-full gap-2 sm:w-auto">
          <input className="input sm:w-56" type="search" placeholder={tx('Search dishes…', 'ค้นหาเมนู…')} value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="btn btn-primary shrink-0 py-2.5" onClick={() => setEditing('new')}>＋ {tx('Add item', 'เพิ่มเมนู')}</button>
        </div>
      </div>
      <p className="flex items-start gap-2 rounded-2xl bg-leaf-soft px-4 py-2.5 text-sm text-leaf"><Lightbulb className="mt-0.5 size-4 shrink-0" aria-hidden />{tx('Toggles go live instantly: open a table in another tab and flip “Available” to see the dish sell out.', 'การเปลี่ยนแปลงมีผลทันที: เปิดหน้าโต๊ะในอีกแท็บแล้วลองปิด “มีขาย” เพื่อดูเมนูหมด')}</p>

      {!groups.length && <Empty icon={<Search />} title={tx('No dishes match', 'ไม่พบเมนู')} />}
      {groups.map((g) => (
        <section key={g.id}>
          <h2 className="mb-2 text-xs font-bold tracking-[0.18em] text-muted uppercase">{g.title}</h2>
          <ul className="card divide-y divide-line overflow-hidden p-0">
            {g.items.map((i) => (
              <li key={i.id} className={cx('flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap', !i.available && 'bg-sand/40')}>
                <FoodArt item={i} size="sm" className={cx('size-12 rounded-xl', !i.available && 'grayscale')} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{L(i.name)} <Spicy level={i.spicy} />{i.veg && <Leaf className="ml-1 inline size-3.5 align-[-0.1em] text-leaf" aria-label="Vegetarian" />}{i.hidden && <span className="ml-1.5 rounded-full bg-ink/10 px-2 text-[0.68rem] font-bold text-cocoa">{tx('hidden', 'ซ่อน')}</span>}</p>
                  <p className="text-xs text-muted">{baht(i.price)} · {i.prepMin} {tx('min', 'นาที')}{i.options.length > 0 && ` · ${i.options.length} ${tx('option groups', 'กลุ่มตัวเลือก')}`}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Toggle on={i.available} disabled={busy === i.id} label={i.available ? tx('Available', 'มีขาย') : tx('Sold out', 'หมด')}
                    onChange={(v) => patch(i, { available: v }, `${L(i.name)}: ${v ? tx('available', 'มีขาย') : tx('sold out', 'หมด')}`)} />
                  <button className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-2 text-xs font-bold text-cocoa" onClick={() => setEditing(i)}><Pencil className="size-3.5" aria-hidden />{tx('Edit', 'แก้ไข')}</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Sheet open={!!editing} onClose={() => setEditing(null)} wide title={editing === 'new' ? tx('New menu item', 'เพิ่มเมนูใหม่') : tx('Edit item', 'แก้ไขเมนู')}>
        {editing && <ItemForm key={editing === 'new' ? 'new' : editing.id} item={editing === 'new' ? null : editing} categories={categories} onDone={() => setEditing(null)} />}
      </Sheet>
    </div>
  );
}

function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}
      className={cx('flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-xs font-bold transition', on ? 'bg-leaf text-white' : 'bg-chili/15 text-chili-deep')}>
      <span className={cx('grid size-6 place-items-center rounded-full bg-white text-[0.7rem] shadow transition', on ? 'text-leaf' : 'text-chili')}>{on ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : <X className="size-3.5" strokeWidth={3} aria-hidden />}</span>
      <span className="w-14 text-left">{label}</span>
    </button>
  );
}

const EMOJIS = ['🍛', '🍜', '🥘', '🍲', '🥟', '🍢', '🥗', '🍤', '🍗', '🥭', '🍮', '🍨', '🧋', '🥤', '🍵', '☕', '🍹', '🌶️', '🫓', '🍚'];
const COLORS = ['#E8A33D', '#D9672E', '#B4432F', '#7A8B3E', '#C98B2B', '#5C3A2E', '#E0B872', '#9C5B8E'];

function ItemForm({ item, categories, onDone }: { item: MenuItem | null; categories: Category[]; onDone: () => void }) {
  const tx = useTx();
  const { L } = useLang();
  const { pin, onAuthError } = usePin();
  const qc = useQueryClient();
  const toast = useToast();
  const [f, setF] = useState({
    nameEn: item?.name.en ?? '', nameTh: item?.name.th ?? '', descEn: item?.desc.en ?? '', descTh: item?.desc.th ?? '',
    price: String(item?.price ?? ''), prepMin: String(item?.prepMin ?? 10), spicy: item?.spicy ?? 0, veg: item?.veg ?? false,
    popular: item?.popular ?? false, hidden: item?.hidden ?? false, emoji: item?.emoji ?? '🍛', color: item?.color ?? COLORS[0],
    categoryId: item?.categoryId ?? categories[0]?.id ?? '',
  });
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const price = Number(f.price);
    const prepMin = Number(f.prepMin);
    if (!f.nameEn.trim() || !f.nameTh.trim()) return toast(tx('Add the name in English and Thai', 'ใส่ชื่อภาษาอังกฤษและไทย'), 'error');
    if (!Number.isInteger(price) || price < 1 || price > 10000) return toast(tx('Price must be a whole number, 1–10,000', 'ราคาต้องเป็นจำนวนเต็ม 1–10,000'), 'error');
    if (!Number.isInteger(prepMin) || prepMin < 1 || prepMin > 90) return toast(tx('Prep time is 1–90 minutes', 'เวลาเตรียม 1–90 นาที'), 'error');
    const body: Record<string, unknown> = {
      name: { en: f.nameEn.trim(), th: f.nameTh.trim() }, desc: { en: f.descEn.trim(), th: f.descTh.trim() },
      price, prepMin, spicy: f.spicy, veg: f.veg, popular: f.popular, hidden: f.hidden, emoji: f.emoji,
    };
    setSaving(true);
    try {
      if (item) await endpoints.updateItem(pin, item.id, body);
      else await endpoints.createItem(pin, { ...body, categoryId: f.categoryId, color: f.color });
      toast(item ? tx('Saved', 'บันทึกแล้ว') : tx('Added to the menu', 'เพิ่มในเมนูแล้ว'));
      await qc.invalidateQueries({ queryKey: ['admin-menu'] });
      void qc.invalidateQueries({ queryKey: ['menu'] });
      onDone();
    } catch (err) { if (!onAuthError(err)) toast(err instanceof Error ? err.message : 'Error', 'error'); }
    finally { setSaving(false); }
  };

  const field = 'block text-xs font-bold text-cocoa';
  return (
    <form onSubmit={save} className="space-y-4">
      <div className="flex items-center gap-4">
        <FoodArt item={{ emoji: f.emoji, color: f.color }} size="md" className="size-20 rounded-2xl" />
        <div className="min-w-0">
          <p className="font-display text-xl font-semibold">{f.nameEn || tx('New dish', 'เมนูใหม่')}</p>
          <p className="text-sm text-muted">{f.nameTh}</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={field}>{tx('Name (English)', 'ชื่อ (อังกฤษ)')}<input className="input mt-1" value={f.nameEn} maxLength={80} onChange={(e) => set('nameEn', e.target.value)} required /></label>
        <label className={field}>{tx('Name (Thai)', 'ชื่อ (ไทย)')}<input className="input mt-1" value={f.nameTh} maxLength={80} onChange={(e) => set('nameTh', e.target.value)} required /></label>
        <label className={field}>{tx('Description (English)', 'คำอธิบาย (อังกฤษ)')}<textarea className="input mt-1" rows={2} maxLength={300} value={f.descEn} onChange={(e) => set('descEn', e.target.value)} /></label>
        <label className={field}>{tx('Description (Thai)', 'คำอธิบาย (ไทย)')}<textarea className="input mt-1" rows={2} maxLength={300} value={f.descTh} onChange={(e) => set('descTh', e.target.value)} /></label>
        <label className={field}>{tx('Price (THB)', 'ราคา (บาท)')}<input className="input mt-1" inputMode="numeric" value={f.price} onChange={(e) => set('price', e.target.value.replace(/\D/g, ''))} required /></label>
        <label className={field}>{tx('Prep time (min)', 'เวลาเตรียม (นาที)')}<input className="input mt-1" inputMode="numeric" value={f.prepMin} onChange={(e) => set('prepMin', e.target.value.replace(/\D/g, ''))} /></label>
        {!item && (
          <label className={field}>{tx('Category', 'หมวดหมู่')}
            <select className="input mt-1" value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.emoji} {L(c.name)}</option>)}
            </select>
          </label>
        )}
        <div className={field}>{tx('Spice level', 'ระดับความเผ็ด')}
          <div className="mt-1 flex gap-1.5">
            {[0, 1, 2, 3].map((n) => <button type="button" key={n} className="chip" aria-pressed={f.spicy === n} onClick={() => set('spicy', n)}>{n ? <Spicy level={n} /> : tx('None', 'ไม่เผ็ด')}</button>)}
          </div>
        </div>
      </div>
      <div className={field}>{tx('Illustration', 'ภาพประกอบ')}
        <div className="mt-1 flex flex-wrap gap-1.5">
          {EMOJIS.map((e) => <button type="button" key={e} aria-pressed={f.emoji === e} onClick={() => set('emoji', e)} className={cx('grid size-10 place-items-center rounded-xl text-xl', f.emoji === e ? 'bg-ink ring-2 ring-saffron' : 'bg-sand')}>{e}</button>)}
        </div>
        {!item && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {COLORS.map((c) => <button type="button" key={c} aria-label={c} aria-pressed={f.color === c} onClick={() => set('color', c)} className={cx('size-8 rounded-full', f.color === c && 'ring-2 ring-ink ring-offset-2')} style={{ background: c }} />)}
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="chip" aria-pressed={f.veg} onClick={() => set('veg', !f.veg)}><Leaf className="size-4" aria-hidden />{tx('Vegetarian', 'มังสวิรัติ')}</button>
        <button type="button" className="chip" aria-pressed={f.popular} onClick={() => set('popular', !f.popular)}><Star className="size-4" aria-hidden />{tx('Popular', 'ยอดนิยม')}</button>
        <button type="button" className="chip" aria-pressed={f.hidden} onClick={() => set('hidden', !f.hidden)}>{f.hidden ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}{tx('Hide from menu', 'ซ่อนจากเมนู')}</button>
      </div>
      {item && item.options.length > 0 && <p className="text-xs text-muted">{tx('Option groups (spice, size, add-ons) are kept as they are.', 'กลุ่มตัวเลือก (ความเผ็ด ขนาด ท็อปปิ้ง) จะคงเดิม')}</p>}
      <div className="flex gap-2 pt-1">
        <button type="button" className="btn btn-ghost flex-1" onClick={onDone}>{tx('Cancel', 'ยกเลิก')}</button>
        <button className="btn btn-primary flex-1" disabled={saving}>{saving && <Spinner />} {item ? tx('Save changes', 'บันทึก') : tx('Add to menu', 'เพิ่มในเมนู')}</button>
      </div>
    </form>
  );
}

// ── QR codes ────────────────────────────────────────────────────────────────
function QrCodes() {
  const tx = useTx();
  const { pin, onAuthError } = usePin();
  const origin = window.location.origin;
  const floor = useQuery({ queryKey: ['floor'], queryFn: () => endpoints.floor(pin) });
  useEffect(() => { if (floor.error) onAuthError(floor.error); }, [floor.error, onAuthError]);
  const now = Date.now();
  const { lang } = useLang();
  return (
    <div>
      <div className="no-print mb-5 flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">{tx('Table QR codes', 'QR โค้ดประจำโต๊ะ')}</h1>
          <p className="text-sm text-muted">{tx('Each code opens that table’s live menu. Print, cut out and place on the table.', 'แต่ละโค้ดเปิดเมนูของโต๊ะนั้น พิมพ์ ตัด แล้ววางบนโต๊ะ')}</p>
        </div>
        <button className="btn btn-primary ml-auto" onClick={() => window.print()}><Printer className="size-4" aria-hidden />{tx('Print all', 'พิมพ์ทั้งหมด')}</button>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 print:grid-cols-3 print:gap-3">
        {TABLE_IDS.map((id) => {
          const url = `${origin}/t/${id}`;
          const t = floor.data?.tables.find((x) => x.id === id);
          return (
            <div key={id} className="card print-plain flex break-inside-avoid flex-col items-center p-4 text-center print:border print:border-dashed print:border-line">
              <div className="flex items-center gap-2"><Logo size={22} /><span className="font-display text-sm font-semibold">Baan Saffron</span></div>
              <p className="mt-2 font-display text-4xl font-semibold">{id}</p>
              <QR value={url} size={150} className="mt-2 rounded-lg" />
              <p className="mt-2 text-sm font-bold">{tx('Scan to order', 'สแกนเพื่อสั่งอาหาร')} · สแกนสั่งอาหาร</p>
              <p className="mt-1 text-xs break-all text-muted">{url.replace(/^https?:\/\//, '')}</p>
              <div className="no-print mt-3 flex w-full items-center justify-between gap-2 border-t border-line pt-3 text-xs">
                <span className="text-muted">{t?.since ? ago(t.since, now, lang) : tx('Empty', 'ว่าง')}</span>
                <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-chili">{tx('Open', 'เปิด')}<ArrowUpRight className="size-3.5" aria-hidden /></a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
