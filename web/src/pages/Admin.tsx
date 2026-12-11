import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, EyeOff, Info, LayoutDashboard, Leaf, Lock, Pencil, Plus, Printer, QrCode, RotateCcw, Search, Star, UtensilsCrossed } from 'lucide-react';
import { TABLE_IDS } from '../../../shared/config';
import type { Category, L10n, MenuItem, PayMethod, StatsView } from '../lib/types-extra';
import { ApiError, endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { useLive } from '../lib/realtime';
import { baht, clock, cx, ago } from '../lib/format';
import { PinGate, usePin } from '../components/PinGate';
import { CountUp, Empty, FoodArt, LiveBadge, Logo, QR, Sheet, Spicy, Spinner, useToast } from '../components/ui';
import { ConsoleLang, Segmented, ToolButton, useTx, type Icon } from '../components/console';

export default function Admin() {
  return <PinGate role="admin"><AdminScreen /></PinGate>;
}

/** Chart colours, validated with the dataviz palette checker on a white surface: all checks pass. */
const SERIES = '#b87512';
const METHOD_COLOR: Record<PayMethod, string> = { promptpay: '#3f6fb0', card: '#b87512' };
const METHOD_LABEL: Record<PayMethod, L10n> = { promptpay: { en: 'PromptPay QR', th: 'พร้อมเพย์ QR' }, card: { en: 'Card', th: 'บัตร' } };

type Tab = 'overview' | 'menu' | 'qr';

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

  const TABS: { id: Tab; label: string; icon: Icon }[] = [
    { id: 'overview', label: tx('Overview', 'ภาพรวม'), icon: LayoutDashboard },
    { id: 'menu', label: tx('Menu', 'เมนู'), icon: UtensilsCrossed },
    { id: 'qr', label: tx('Table QR codes', 'QR โต๊ะ'), icon: QrCode },
  ];

  return (
    <div className="min-h-dvh bg-con-bg text-con-text lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      {/* Sidebar (desktop) */}
      <aside className="no-print sticky top-0 hidden h-dvh flex-col border-r border-con-line bg-con-surface px-3 py-4 lg:flex">
        <Link to="/" className="flex items-center gap-2.5 px-2">
          <Logo size={30} />
          <span className="leading-tight">
            <span className="block text-[0.95rem] font-bold">Baan Saffron</span>
            <span className="block text-xs text-con-muted">{tx('Owner console', 'หน้าจัดการร้าน')}</span>
          </span>
        </Link>
        <nav className="mt-8 space-y-0.5" aria-label={tx('Sections', 'ส่วนต่าง ๆ')}>
          {TABS.map((x) => (
            <button key={x.id} onClick={() => setTab(x.id)} aria-current={tab === x.id ? 'page' : undefined}
              className={cx('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors',
                tab === x.id ? 'bg-con-subtle text-con-text' : 'text-con-muted hover:bg-con-subtle/60 hover:text-con-text')}>
              <x.icon className={cx('size-4', tab === x.id && 'text-chili')} aria-hidden />{x.label}
            </button>
          ))}
        </nav>
        <div className="mt-auto space-y-3 border-t border-con-line px-1 pt-4">
          <div className="flex items-center justify-between gap-2 px-1.5">
            <LiveBadge mode={mode} />
            <ConsoleLang />
          </div>
          <div className="flex flex-col items-start gap-0.5">
            <ToolButton icon={RotateCcw} label={tx('Reset demo data', 'รีเซ็ตข้อมูลเดโม')} onClick={() => setConfirmReset(true)} />
            <ToolButton icon={Lock} label={tx('Lock', 'ล็อก')} onClick={lock} />
          </div>
        </div>
      </aside>

      {/* Top bar (phone and tablet) */}
      <header className="no-print sticky top-0 z-20 border-b border-con-line bg-con-surface lg:hidden">
        <div className="flex items-center gap-2 px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2"><Logo size={26} /><span className="font-bold">{tx('Owner', 'เจ้าของร้าน')}</span></Link>
          <LiveBadge mode={mode} />
          <div className="ml-auto flex items-center gap-1">
            <ConsoleLang />
            <ToolButton hideLabel icon={RotateCcw} label={tx('Reset demo data', 'รีเซ็ตข้อมูลเดโม')} onClick={() => setConfirmReset(true)} />
            <ToolButton hideLabel icon={Lock} label={tx('Lock', 'ล็อก')} onClick={lock} />
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 no-scrollbar" aria-label={tx('Sections', 'ส่วนต่าง ๆ')}>
          {TABS.map((x) => (
            <button key={x.id} onClick={() => setTab(x.id)} aria-current={tab === x.id ? 'page' : undefined}
              className={cx('flex items-center gap-1.5 border-b-2 px-2.5 py-2.5 text-sm font-semibold whitespace-nowrap',
                tab === x.id ? 'border-chili text-con-text' : 'border-transparent text-con-muted')}>
              <x.icon className="size-4" aria-hidden />{x.label}
            </button>
          ))}
        </nav>
      </header>

      <main key={tab} className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:px-6 lg:px-10 lg:pt-9 animate-[fade-up_.35s_ease-out]">
        {tab === 'overview' && <Overview range={range} setRange={setRange} />}
        {tab === 'menu' && <MenuManager />}
        {tab === 'qr' && <QrCodes />}
      </main>

      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)} title={tx('Reset demo data?', 'รีเซ็ตข้อมูลสาธิต?')}>
        <p className="text-sm text-con-muted">{tx(
          'Reseeds the database: a fresh week of sales history, a few busy tables, and the original menu. Everything placed since is wiped for every viewer.',
          'สร้างข้อมูลใหม่ทั้งหมด: ประวัติยอดขาย 1 สัปดาห์ โต๊ะที่มีลูกค้า และเมนูเริ่มต้น ข้อมูลที่สร้างหลังจากนั้นจะถูกลบสำหรับทุกคน',
        )}</p>
        <div className="mt-5 flex gap-2">
          <button className="cbtn cbtn-outline flex-1" onClick={() => setConfirmReset(false)}>{tx('Cancel', 'ยกเลิก')}</button>
          <button className="cbtn cbtn-primary flex-1" disabled={resetting} onClick={reset}>{resetting ? <Spinner className="size-4" /> : <RotateCcw className="size-4" />} {tx('Reset', 'รีเซ็ต')}</button>
        </div>
      </Sheet>
    </div>
  );
}

function PageHeader({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight sm:text-[1.7rem]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-con-muted">{sub}</p>}
      </div>
      {children && <div className="ml-auto flex w-full flex-wrap items-center gap-2 sm:w-auto">{children}</div>}
    </div>
  );
}

function PanelHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start gap-x-3 gap-y-1 border-b border-con-line px-5 py-3.5">
      <div>
        <h2 className="text-[0.95rem] font-bold">{title}</h2>
        {sub && <p className="text-xs text-con-muted">{sub}</p>}
      </div>
      {children && <div className="ml-auto">{children}</div>}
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
    <div>
      <PageHeader title={range === 'today' ? tx('Today', 'วันนี้') : tx('Last 7 days', '7 วันที่ผ่านมา')} sub={tx('Sales, kitchen speed and guest feedback. Updates live.', 'ยอดขาย ความเร็วครัว และความเห็นลูกค้า อัปเดตแบบเรียลไทม์')}>
        <Segmented label={tx('Date range', 'ช่วงเวลา')} value={range} onChange={setRange}
          options={[{ id: 'today', label: tx('Today', 'วันนี้') }, { id: '7d', label: tx('7 days', '7 วัน') }]} />
      </PageHeader>

      {!s ? (q.error ? <Empty icon="⚠️" title={q.error instanceof ApiError ? q.error.message : 'Error'} /> : <div className="grid place-items-center py-24 text-saffron-deep"><Spinner className="size-8" /></div>) : (
        <div className="space-y-5">
          {/* Right now */}
          <div className="panel flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 text-sm">
            <span className="eyebrow">{tx('Right now', 'ตอนนี้')}</span>
            <NowStat label={tx('Tables seated', 'โต๊ะที่มีลูกค้า')} value={`${s.live.openTables} / ${TABLE_IDS.length}`} />
            <NowStat label={tx('Orders in kitchen', 'ออเดอร์ในครัว')} value={s.live.activeOrders} />
            <NowStat label={tx('Waiter calls', 'การเรียกพนักงาน')} value={s.live.openCalls} alert={s.live.openCalls > 0} />
          </div>

          {/* Key numbers */}
          <div className="panel grid grid-cols-2 md:grid-cols-4">
            <Kpi label={tx('Sales', 'ยอดขาย')} value={<CountUp value={s.sales} format={baht} />}
              sub={tx(`${s.bills} paid bills · ${baht(s.tips)} tips`, `${s.bills} บิล · ทิป ${baht(s.tips)}`)} className="border-b border-con-line md:border-b-0" />
            <Kpi label={tx('Orders', 'ออเดอร์')} value={<CountUp value={s.orders} />} sub={tx('sent to the kitchen', 'ส่งเข้าครัว')} className="border-b border-l border-con-line md:border-b-0" />
            <Kpi label={tx('Average bill', 'ยอดเฉลี่ยต่อบิล')} value={<CountUp value={s.avgOrderValue} format={baht} />}
              sub={tx(`before tips · ${baht(s.discounts)} rewards`, `ไม่รวมทิป · ส่วนลด ${baht(s.discounts)}`)} className="md:border-l md:border-con-line" />
            <Kpi label={tx('Average prep time', 'เวลาเตรียมเฉลี่ย')} value={s.avgPrepMin == null ? '—' : <><CountUp value={s.avgPrepMin} format={(n) => n.toFixed(1)} /> <span className="text-base font-semibold text-con-muted">{tx('min', 'นาที')}</span></>}
              sub={tx('from order to ready', 'จากสั่งถึงพร้อมเสิร์ฟ')} className="border-l border-con-line" />
          </div>

          <section className="panel">
            <PanelHead title={range === 'today' ? tx('Sales by hour', 'ยอดขายรายชั่วโมง') : tx('Sales by day', 'ยอดขายรายวัน')} sub={tx('Paid bills, excluding tips · Bangkok time', 'บิลที่ชำระแล้ว ไม่รวมทิป · เวลากรุงเทพฯ')}>
              <button className="text-xs font-semibold text-con-muted underline decoration-dotted underline-offset-4 hover:text-con-text" onClick={() => setTableView((v) => !v)}>
                {tableView ? tx('Show chart', 'แสดงกราฟ') : tx('Show as table', 'แสดงเป็นตาราง')}
              </button>
            </PanelHead>
            <div className="px-5 pt-2 pb-4"><SalesChart s={s} tableView={tableView} /></div>
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
            <section className="panel">
              <PanelHead title={tx('Top items', 'เมนูขายดี')} sub={tx('Portions ordered and revenue', 'จำนวนที่สั่งและรายได้')} />
              {!s.topItems.length ? <p className="py-10 text-center text-sm text-con-muted">{tx('No orders yet', 'ยังไม่มีออเดอร์')}</p> : (
                <ol className="space-y-3.5 px-5 py-4">
                  {s.topItems.map((it, idx) => {
                    const max = s.topItems[0].qty || 1;
                    return (
                      <li key={it.itemId} className="text-sm">
                        <div className="flex items-baseline gap-3">
                          <span className="w-4 text-xs text-con-muted tabular">{idx + 1}</span>
                          <span className="min-w-0 flex-1 truncate font-semibold">{L(it.name)}</span>
                          <span className="tabular"><b>{it.qty}</b> <span className="text-con-muted">· {baht(it.revenue)}</span></span>
                        </div>
                        <div className="mt-1.5 ml-7 h-1.5 overflow-hidden rounded-full bg-con-subtle">
                          <div className="h-full origin-left rounded-full" style={{ width: `${Math.max(3, (it.qty / max) * 100)}%`, background: SERIES, animation: `grow-x .8s cubic-bezier(.2,.8,.2,1) ${idx * 70}ms both` }} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            <section className="panel">
              <PanelHead title={tx('Payment methods', 'วิธีชำระเงิน')} sub={tx('Share of amount paid (mock payments)', 'สัดส่วนยอดที่ชำระ (การชำระเงินจำลอง)')} />
              <div className="px-5 py-4"><MethodSplit methods={s.methods} /></div>
            </section>
          </div>

          <section className="panel">
            <PanelHead title={tx('Latest reviews', 'รีวิวล่าสุด')}>
              {s.rating.avg != null && (
                <span className="flex items-center gap-1.5 text-sm">
                  <Star className="size-4 fill-saffron text-saffron" aria-hidden />
                  <b className="tabular">{s.rating.avg.toFixed(1)}</b>
                  <span className="text-con-muted">{tx(`average · ${s.rating.count} ${s.rating.count === 1 ? 'review' : 'reviews'} ${range === 'today' ? 'today' : 'this week'}`, `เฉลี่ย · ${s.rating.count} รีวิว`)}</span>
                </span>
              )}
            </PanelHead>
            {!s.rating.latest.length ? <p className="py-8 text-center text-sm text-con-muted">{tx('No reviews yet', 'ยังไม่มีรีวิว')}</p> : (
              <ul className="divide-y divide-con-line">
                {s.rating.latest.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3">
                    <span className="flex shrink-0 gap-0.5 pt-0.5" aria-label={`${r.rating} of 5`}>
                      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cx('size-3.5', n <= r.rating ? 'fill-saffron text-saffron' : 'text-con-line-strong')} aria-hidden />)}
                    </span>
                    <p className="min-w-0 flex-1 text-sm">{r.comment ? `“${r.comment}”` : <span className="text-con-muted">{tx('No comment', 'ไม่มีความเห็น')}</span>}</p>
                    <span className="text-xs text-con-muted tabular">{r.tableId} · {clock(r.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function NowStat({ label, value, alert = false }: { label: string; value: ReactNode; alert?: boolean }) {
  return (
    <span className={cx('flex items-center gap-2', alert ? 'text-chili-deep' : 'text-con-muted')}>
      {alert && <span className="size-2 rounded-full bg-chili" aria-hidden />}
      {label} <b className={cx('tabular', alert ? 'text-chili-deep' : 'text-con-text')}>{value}</b>
    </span>
  );
}

function Kpi({ label, value, sub, className }: { label: string; value: ReactNode; sub?: string; className?: string }) {
  return (
    <div className={cx('px-5 py-4', className)}>
      <p className="text-xs font-semibold text-con-muted">{label}</p>
      <p className="mt-1.5 text-[1.65rem] leading-none font-bold tracking-tight tabular">{value}</p>
      {sub && <p className="mt-2 text-xs text-con-muted">{sub}</p>}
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
      <table className="mt-2 w-full text-sm">
        <thead><tr className="border-b border-con-line text-left text-xs text-con-muted"><th className="py-2 font-semibold">{s.range === '7d' ? tx('Day', 'วัน') : tx('Hour', 'ชั่วโมง')}</th><th className="py-2 text-right font-semibold">{tx('Sales', 'ยอดขาย')}</th></tr></thead>
        <tbody>{bars.map((b) => <tr key={b.key} className="border-b border-con-line/70 last:border-b-0"><td className="py-2">{b.full}</td><td className="py-2 text-right tabular">{baht(b.value)}</td></tr>)}</tbody>
      </table>
    );
  }

  return (
    <div className="relative mt-4 grid grid-cols-[2.6rem_1fr] gap-2">
      <div className="relative h-56 text-right text-[0.68rem] text-con-muted tabular" aria-hidden>
        {ticks.map((t) => <span key={t} className="absolute right-0" style={{ bottom: `${(t / max) * 100}%`, transform: 'translateY(50%)' }}>{compact(t)}</span>)}
      </div>
      <div>
        <div className="relative h-56">
          {ticks.map((t) => <div key={t} className={cx('absolute inset-x-0 border-t', t === 0 ? 'border-con-line-strong' : 'border-dashed border-con-line')} style={{ bottom: `${(t / max) * 100}%` }} />)}
          <div className="absolute inset-0 flex items-end" role="list" aria-label={tx('Sales chart', 'กราฟยอดขาย')}>
            {bars.map((b, i) => (
              <div key={b.key} role="listitem" tabIndex={0} aria-label={`${b.full}: ${baht(b.value)}`}
                className="relative flex h-full flex-1 cursor-default items-end justify-center outline-none"
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
                {hover === i && <div className="absolute inset-0 rounded-md bg-con-subtle" />}
                <div className="relative w-[58%] max-w-7 origin-bottom rounded-t-[3px]" style={{ height: `${(b.value / max) * 100}%`, minHeight: b.value ? 2 : 0, background: SERIES, animation: `grow-y .7s cubic-bezier(.2,.8,.2,1) ${i * 30}ms both` }}>
                  {i === peak && b.value > 0 && hover == null && (
                    <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[0.68rem] font-bold whitespace-nowrap tabular">{compact(b.value)}</span>
                  )}
                </div>
                {hover === i && (
                  <div className="pointer-events-none absolute bottom-full z-10 mb-1 rounded-lg bg-con-text px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg"
                    style={i > bars.length * 0.7 ? { right: 0 } : i < bars.length * 0.3 ? { left: 0 } : { left: '50%', transform: 'translateX(-50%)' }}>
                    <span className="block text-white/70">{b.full}</span>
                    <b className="tabular">{baht(b.value)}</b>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-2 flex text-[0.68rem] text-con-muted" aria-hidden>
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
  if (!total) return <p className="py-8 text-center text-sm text-con-muted">{tx('No payments yet', 'ยังไม่มีการชำระเงิน')}</p>;
  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full" role="img" aria-label={rows.map((r) => `${L(METHOD_LABEL[r.method])} ${Math.round((r.amount / total) * 100)}%`).join(', ')}>
        {rows.filter((r) => r.amount > 0).map((r) => (
          <div key={r.method} title={`${L(METHOD_LABEL[r.method])}: ${baht(r.amount)}`} style={{ width: `${(r.amount / total) * 100}%`, background: METHOD_COLOR[r.method] }} />
        ))}
      </div>
      <table className="mt-4 w-full text-sm">
        <thead><tr className="text-left text-xs text-con-muted"><th className="pb-2 font-semibold">{tx('Method', 'วิธี')}</th><th className="pb-2 text-right font-semibold">{tx('Payments', 'ครั้ง')}</th><th className="pb-2 text-right font-semibold">{tx('Amount', 'ยอด')}</th><th className="pb-2 text-right font-semibold">%</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.method} className="border-t border-con-line">
              <td className="py-2.5"><span className="flex items-center gap-2 font-semibold"><span className="size-2.5 rounded-full" style={{ background: METHOD_COLOR[r.method] }} />{L(METHOD_LABEL[r.method])}</span></td>
              <td className="py-2.5 text-right tabular">{r.count}</td>
              <td className="py-2.5 text-right tabular">{baht(r.amount)}</td>
              <td className="py-2.5 text-right font-bold tabular">{Math.round((r.amount / total) * 100)}%</td>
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
  const [filter, setFilter] = useState<string>('all');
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

  if (!q.data) return <div className="grid place-items-center py-24 text-saffron-deep"><Spinner className="size-8" /></div>;
  const { categories, items } = q.data;
  const needle = search.trim().toLowerCase();
  const match = (i: MenuItem) => (!needle || `${i.name.en} ${i.name.th}`.toLowerCase().includes(needle)) && (filter !== 'soldout' || !i.available);
  const groups: { id: string; title: string; items: MenuItem[] }[] = [
    ...categories.map((c) => ({ id: c.id, title: L(c.name), items: items.filter((i) => i.kind === 'item' && i.categoryId === c.id && match(i)) })),
    { id: 'combos', title: tx('Combo deals', 'เซ็ตคอมโบ'), items: items.filter((i) => i.kind === 'combo' && match(i)) },
  ].filter((g) => g.items.length && (filter === 'all' || filter === 'soldout' || filter === g.id));
  const soldOut = items.filter((i) => !i.available).length;
  const filters = [
    { id: 'all', label: tx('All', 'ทั้งหมด'), n: items.length },
    ...categories.map((c) => ({ id: c.id, label: L(c.name), n: items.filter((i) => i.kind === 'item' && i.categoryId === c.id).length })),
    { id: 'combos', label: tx('Combos', 'คอมโบ'), n: items.filter((i) => i.kind === 'combo').length },
    { id: 'soldout', label: tx('Sold out', 'หมด'), n: soldOut },
  ];

  return (
    <div>
      <PageHeader title={tx('Menu', 'เมนู')} sub={tx(`${items.length} dishes · ${soldOut} sold out · changes reach guests instantly`, `${items.length} รายการ · หมด ${soldOut} · การเปลี่ยนแปลงถึงลูกค้าทันที`)}>
        <label className="relative w-full sm:w-60">
          <span className="sr-only">{tx('Search dishes', 'ค้นหาเมนู')}</span>
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-con-muted" aria-hidden />
          <input className="cinput pl-8" type="search" placeholder={tx('Search dishes', 'ค้นหาเมนู')} value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <button className="cbtn cbtn-primary w-full sm:w-auto" onClick={() => setEditing('new')}><Plus className="size-4" aria-hidden />{tx('Add dish', 'เพิ่มเมนู')}</button>
      </PageHeader>

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar" role="radiogroup" aria-label={tx('Filter', 'กรอง')}>
        {filters.map((f) => (
          <button key={f.id} role="radio" aria-checked={filter === f.id} onClick={() => setFilter(f.id)}
            className={cx('inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold transition-colors',
              filter === f.id ? 'border-con-text bg-con-text text-white' : 'border-con-line bg-con-surface text-con-muted hover:text-con-text')}>
            {f.label}<span className={cx('text-xs tabular', filter === f.id ? 'text-white/70' : 'text-con-muted/80')}>{f.n}</span>
          </button>
        ))}
      </div>

      {!groups.length && <div className="panel"><Empty icon="🔍" title={filter === 'soldout' && !needle ? tx('Nothing is sold out', 'ไม่มีเมนูที่หมด') : tx('No dishes match', 'ไม่พบเมนู')} /></div>}
      <div className="space-y-5">
        {groups.map((g) => (
          <section key={g.id} className="panel overflow-hidden">
            <div className="flex items-center gap-3 border-b border-con-line bg-con-subtle/60 px-4 py-2">
              <h2 className="text-sm font-bold">{g.title}</h2>
              <span className="text-xs text-con-muted tabular">{g.items.length}</span>
              <span className="ml-auto hidden w-20 text-right text-xs font-semibold text-con-muted sm:block">{tx('Price', 'ราคา')}</span>
              <span className="hidden w-16 text-right text-xs font-semibold text-con-muted sm:block">{tx('Prep', 'เวลา')}</span>
              <span className="hidden w-[8.5rem] text-xs font-semibold text-con-muted sm:block">{tx('On the menu', 'สถานะ')}</span>
              <span className="hidden w-9 sm:block" />
            </div>
            <ul className="divide-y divide-con-line">
              {g.items.map((i) => (
                <li key={i.id} className={cx('flex items-center gap-3 px-4 py-2.5', !i.available && 'bg-con-subtle/50')}>
                  <FoodArt item={i} size="sm" className={cx('size-10 rounded-lg', !i.available && 'opacity-60 grayscale')} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-semibold">
                      <span className="truncate">{L(i.name)}</span>
                      {i.veg && <Leaf className="size-3.5 shrink-0 text-leaf" aria-label={tx('Vegetarian', 'มังสวิรัติ')} />}
                      <Spicy level={i.spicy} className="shrink-0 text-[0.65rem]" />
                      {i.hidden && <span className="inline-flex shrink-0 items-center gap-1 rounded bg-con-subtle px-1.5 text-[0.68rem] font-semibold text-con-muted"><EyeOff className="size-3" aria-hidden />{tx('hidden', 'ซ่อน')}</span>}
                    </p>
                    <p className="text-xs text-con-muted">
                      <span className="sm:hidden">{baht(i.price)} · {i.prepMin} {tx('min', 'นาที')}</span>
                      <span className="hidden sm:inline">{i.options.length > 0 ? tx(`${i.options.length} option ${i.options.length === 1 ? 'group' : 'groups'}`, `${i.options.length} กลุ่มตัวเลือก`) : tx('No options', 'ไม่มีตัวเลือก')}</span>
                    </p>
                  </div>
                  <span className="hidden w-20 text-right text-sm font-semibold tabular sm:block">{baht(i.price)}</span>
                  <span className="hidden w-16 text-right text-sm text-con-muted tabular sm:block">{i.prepMin} {tx('min', 'นาที')}</span>
                  <Switch on={i.available} disabled={busy === i.id} onLabel={tx('Available', 'มีขาย')} offLabel={tx('Sold out', 'หมด')} name={L(i.name)}
                    onChange={(v) => patch(i, { available: v }, `${L(i.name)}: ${v ? tx('available', 'มีขาย') : tx('sold out', 'หมด')}`)} />
                  <button className="grid size-9 shrink-0 place-items-center rounded-lg text-con-muted hover:bg-con-subtle hover:text-con-text" onClick={() => setEditing(i)}
                    aria-label={`${tx('Edit', 'แก้ไข')} ${L(i.name)}`} title={tx('Edit', 'แก้ไข')}>
                    <Pencil className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <Sheet open={!!editing} onClose={() => setEditing(null)} wide title={editing === 'new' ? tx('New dish', 'เพิ่มเมนูใหม่') : tx('Edit dish', 'แก้ไขเมนู')}>
        {editing && <ItemForm key={editing === 'new' ? 'new' : editing.id} item={editing === 'new' ? null : editing} categories={categories} onDone={() => setEditing(null)} />}
      </Sheet>
    </div>
  );
}

function Switch({ on, onChange, onLabel, offLabel, name, disabled }: { on: boolean; onChange: (v: boolean) => void; onLabel: string; offLabel: string; name: string; disabled?: boolean }) {
  return (
    <button role="switch" aria-checked={on} aria-label={`${name}: ${onLabel}`} disabled={disabled} onClick={() => onChange(!on)}
      className="flex shrink-0 items-center gap-2 rounded-lg py-1 text-sm font-semibold disabled:opacity-60 sm:w-[8.5rem]">
      <span className={cx('relative h-5 w-9 rounded-full transition-colors', on ? 'bg-leaf' : 'bg-con-line-strong')}>
        <span className={cx('absolute top-0.5 left-0 size-4 rounded-full bg-white shadow transition-transform', on ? 'translate-x-[1.125rem]' : 'translate-x-0.5')} />
      </span>
      <span className={cx('hidden sm:inline', on ? 'text-con-text' : 'text-chili-deep')}>{on ? onLabel : offLabel}</span>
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

  const field = 'block text-xs font-semibold text-con-muted';
  const check = (k: 'veg' | 'popular' | 'hidden', label: string) => (
    <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
      <input type="checkbox" className="size-4 accent-chili" checked={f[k]} onChange={(e) => set(k, e.target.checked)} />{label}
    </label>
  );
  return (
    <form onSubmit={save} className="space-y-5 text-con-text">
      <div className="flex items-center gap-4">
        <FoodArt item={{ emoji: f.emoji, color: f.color }} size="md" className="size-16 rounded-xl" />
        <div className="min-w-0">
          <p className="text-lg font-bold">{f.nameEn || tx('New dish', 'เมนูใหม่')}</p>
          <p className="text-sm text-con-muted">{f.nameTh || '—'}</p>
        </div>
      </div>

      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="eyebrow mb-2">{tx('Name and description', 'ชื่อและคำอธิบาย')}</legend>
        <label className={field}>{tx('Name (English)', 'ชื่อ (อังกฤษ)')}<input className="cinput mt-1" value={f.nameEn} maxLength={80} onChange={(e) => set('nameEn', e.target.value)} required /></label>
        <label className={field}>{tx('Name (Thai)', 'ชื่อ (ไทย)')}<input className="cinput mt-1" value={f.nameTh} maxLength={80} onChange={(e) => set('nameTh', e.target.value)} required /></label>
        <label className={field}>{tx('Description (English)', 'คำอธิบาย (อังกฤษ)')}<textarea className="cinput mt-1 h-auto py-2" rows={2} maxLength={300} value={f.descEn} onChange={(e) => set('descEn', e.target.value)} /></label>
        <label className={field}>{tx('Description (Thai)', 'คำอธิบาย (ไทย)')}<textarea className="cinput mt-1 h-auto py-2" rows={2} maxLength={300} value={f.descTh} onChange={(e) => set('descTh', e.target.value)} /></label>
      </fieldset>

      <fieldset className="grid gap-3 sm:grid-cols-3">
        <legend className="eyebrow mb-2">{tx('Price and kitchen', 'ราคาและครัว')}</legend>
        <label className={field}>{tx('Price (THB)', 'ราคา (บาท)')}<input className="cinput mt-1" inputMode="numeric" value={f.price} onChange={(e) => set('price', e.target.value.replace(/\D/g, ''))} required /></label>
        <label className={field}>{tx('Prep time (min)', 'เวลาเตรียม (นาที)')}<input className="cinput mt-1" inputMode="numeric" value={f.prepMin} onChange={(e) => set('prepMin', e.target.value.replace(/\D/g, ''))} /></label>
        {!item && (
          <label className={field}>{tx('Category', 'หมวดหมู่')}
            <select className="cinput mt-1" value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{L(c.name)}</option>)}
            </select>
          </label>
        )}
        <div className={cx(field, 'sm:col-span-3')}>{tx('Spice level', 'ระดับความเผ็ด')}
          <div className="mt-1">
            <Segmented label={tx('Spice level', 'ระดับความเผ็ด')} value={String(f.spicy)} onChange={(v) => set('spicy', Number(v))}
              options={[0, 1, 2, 3].map((n) => ({ id: String(n), label: n ? '🌶️'.repeat(n) : tx('None', 'ไม่เผ็ด') }))} />
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend className="eyebrow mb-2">{tx('Picture', 'ภาพประกอบ')}</legend>
        <div className="flex flex-wrap gap-1.5">
          {EMOJIS.map((e) => <button type="button" key={e} aria-pressed={f.emoji === e} onClick={() => set('emoji', e)} className={cx('grid size-9 place-items-center rounded-lg border text-lg', f.emoji === e ? 'border-con-text bg-con-subtle' : 'border-con-line hover:bg-con-subtle')}>{e}</button>)}
        </div>
        {!item && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {COLORS.map((c) => <button type="button" key={c} aria-label={c} aria-pressed={f.color === c} onClick={() => set('color', c)} className={cx('size-7 rounded-full', f.color === c && 'ring-2 ring-con-text ring-offset-2')} style={{ background: c }} />)}
          </div>
        )}
      </fieldset>

      <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
        <legend className="eyebrow mb-2">{tx('Labels', 'ป้ายกำกับ')}</legend>
        {check('veg', tx('Vegetarian', 'มังสวิรัติ'))}
        {check('popular', tx('Popular', 'ยอดนิยม'))}
        {check('hidden', tx('Hide from menu', 'ซ่อนจากเมนู'))}
      </fieldset>
      {item && item.options.length > 0 && <p className="flex items-center gap-1.5 text-xs text-con-muted"><Info className="size-3.5" aria-hidden />{tx('Option groups (spice, size, add-ons) are kept as they are.', 'กลุ่มตัวเลือก (ความเผ็ด ขนาด ท็อปปิ้ง) จะคงเดิม')}</p>}
      <div className="flex gap-2 border-t border-con-line pt-4">
        <button type="button" className="cbtn cbtn-outline flex-1" onClick={onDone}>{tx('Cancel', 'ยกเลิก')}</button>
        <button className="cbtn cbtn-primary flex-1" disabled={saving}>{saving && <Spinner className="size-4" />} {item ? tx('Save changes', 'บันทึก') : tx('Add to menu', 'เพิ่มในเมนู')}</button>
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
      <div className="no-print">
        <PageHeader title={tx('Table QR codes', 'QR โค้ดประจำโต๊ะ')} sub={tx('Each code opens that table’s live menu. Print, cut out and place on the table.', 'แต่ละโค้ดเปิดเมนูของโต๊ะนั้น พิมพ์ ตัด แล้ววางบนโต๊ะ')}>
          <button className="cbtn cbtn-dark" onClick={() => window.print()}><Printer className="size-4" aria-hidden />{tx('Print all', 'พิมพ์ทั้งหมด')}</button>
        </PageHeader>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 print:grid-cols-3 print:gap-3">
        {TABLE_IDS.map((id) => {
          const url = `${origin}/t/${id}`;
          const t = floor.data?.tables.find((x) => x.id === id);
          return (
            <div key={id} className="panel print-plain flex break-inside-avoid flex-col items-center p-4 text-center print:border print:border-dashed print:border-line">
              <div className="flex items-center gap-1.5"><Logo size={18} /><span className="text-xs font-bold">Baan Saffron</span></div>
              <p className="mt-2 text-3xl font-extrabold tracking-tight">{id}</p>
              <QR value={url} size={140} className="mt-2 rounded-md" />
              <p className="mt-2 text-sm font-semibold">{tx('Scan to order', 'สแกนเพื่อสั่งอาหาร')} · สแกนสั่งอาหาร</p>
              <p className="mt-0.5 text-[0.65rem] break-all text-con-muted">{url.replace(/^https?:\/\//, '')}</p>
              <div className="no-print mt-3 flex w-full items-center justify-between gap-2 border-t border-con-line pt-2.5 text-xs">
                <span className="flex items-center gap-1.5 text-con-muted">
                  <span className={cx('size-1.5 rounded-full', t?.since ? 'bg-saffron' : 'bg-con-line-strong')} />
                  {t?.since ? ago(t.since, now, lang) : tx('Empty', 'ว่าง')}
                </span>
                <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-chili hover:underline">{tx('Open', 'เปิด')}<ArrowUpRight className="size-3.5" aria-hidden /></a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
