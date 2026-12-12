import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { DEMO_PINS, TABLE_IDS } from '../../../shared/config';
import type { LiveEvent } from '../../../shared/types';
import { useLang } from '../lib/i18n';
import { useLive } from '../lib/realtime';
import { clock, cx } from '../lib/format';
import { savePin } from '../components/PinGate';
import { LangToggle, LiveBadge, Logo } from '../components/ui';
import { Armchair, Dot, RotateCcw, BarChart3, BookOpen, Check, CircleCheck, ConciergeBell, CreditCard, Flame, Footprints, Gift, PartyPopper, Receipt, RotateCw, ShoppingBag, Smartphone, Sparkles, Star, UtensilsCrossed, type LucideIcon } from 'lucide-react';

type Screen = 'kitchen' | 'staff' | 'admin';
type Pane = 'guest' | Screen;
type Tx = (en: string, th: string) => string;
type Step = { icon: LucideIcon; title: string; body: string; screen: Screen; pane: Pane };

/**
 * Presenter view: a guided tour with the guest's phone and one staff screen side by side.
 * Both are the real pages in iframes, rendered at their native size and scaled to fit,
 * so the kitchen keeps its monitor layout instead of being squeezed into a strip.
 */
export default function DemoSplit() {
  const { lang } = useLang();
  const tx: Tx = (en, th) => (lang === 'th' ? th : en);
  const [table, setTable] = useState('T3');
  const [screen, setScreen] = useState<Screen>('kitchen');
  const [mobilePane, setMobilePane] = useState<Pane>('guest');
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState<Set<Screen>>(() => new Set<Screen>(['kitchen']));

  // Public demo PINs; unlocking here keeps the tour flowing (sessionStorage is shared with same-origin iframes).
  savePin('kitchen', DEMO_PINS.kitchen);
  savePin('staff', DEMO_PINS.staff);
  savePin('admin', DEMO_PINS.admin);

  const steps: Step[] = [
    { icon: ShoppingBag, title: tx('Order on the phone', 'สั่งอาหารในมือถือ'), body: tx('Tap a dish, pick a spice level, then View cart → Send to kitchen.', 'แตะเมนู เลือกระดับเผ็ด แล้วกด ดูตะกร้า → ส่งเข้าครัว'), screen: 'kitchen', pane: 'guest' },
    { icon: Flame, title: tx('Cook it', 'ปรุงอาหาร'), body: tx('The ticket lands under New on the kitchen screen. Tap Start, then Ready, and watch the phone’s tracker move.', 'ตั๋วขึ้นช่อง ใหม่ ที่จอครัว กด เริ่มทำ แล้ว พร้อม ดูสถานะในมือถือเปลี่ยนตาม'), screen: 'kitchen', pane: 'kitchen' },
    { icon: ConciergeBell, title: tx('Serve it', 'เสิร์ฟ'), body: tx('On the waiter floor, tap Mark served. Then press Call a waiter on the phone and see it pop up here.', 'ที่หน้าพนักงาน กด เสิร์ฟแล้ว แล้วลองกด เรียกพนักงาน ในมือถือ'), screen: 'staff', pane: 'staff' },
    { icon: RotateCw, title: tx('Play while waiting', 'เล่นระหว่างรอ'), body: tx('On the phone, open While you wait and spin the wheel. The prize comes off the bill.', 'ในมือถือเปิด ระหว่างรอ แล้วหมุนวงล้อ รางวัลจะหักจากบิล'), screen: 'staff', pane: 'guest' },
    { icon: CreditCard, title: tx('Split & pay', 'แยกบิลและจ่าย'), body: tx('Open Bill, add a tip, split it, then pay by mock PromptPay or card 4242 4242 4242 4242.', 'เปิด บิล ใส่ทิป แยกบิล แล้วจ่ายด้วยพร้อมเพย์จำลองหรือบัตร 4242 4242 4242 4242'), screen: 'staff', pane: 'guest' },
    { icon: BarChart3, title: tx('See the numbers', 'ดูตัวเลข'), body: tx('The owner dashboard already shows the sale. Try Menu → mark a dish Sold out and watch the phone.', 'แดชบอร์ดแสดงยอดขายแล้ว ลอง เมนู → ตั้งเป็นหมด แล้วดูในมือถือ'), screen: 'admin', pane: 'admin' },
  ];

  const showScreen = (s: Screen) => {
    setScreen(s);
    setSeen((x) => (x.has(s) ? x : new Set([...x, s])));
  };
  const go = (i: number) => {
    const n = Math.max(0, Math.min(steps.length - 1, i));
    setStep(n);
    showScreen(steps[n].screen);
    setMobilePane(steps[n].pane);
  };

  const screenName: Record<Screen, string> = { kitchen: tx('Kitchen', 'ครัว'), staff: tx('Waiter', 'พนักงาน'), admin: tx('Owner', 'เจ้าของ') };
  const screenIcon: Record<Screen, LucideIcon> = { kitchen: Flame, staff: ConciergeBell, admin: BarChart3 };
  const screens: Screen[] = ['kitchen', 'staff', 'admin'];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-plum-deep text-cream">
      <header className="mesh relative flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-2.5">
        <div className="blob -top-24 left-10 size-60 bg-chili/40" />
        <div className="blob -top-28 right-24 size-60 bg-saffron/25" style={{ animationDelay: '-6s' }} />
        <Link to="/" className="relative flex items-center gap-2.5">
          <Logo size={30} />
          <div className="leading-tight">
            <h1 className="block font-display text-lg font-semibold">{tx('Live demo', 'เดโมสด')}</h1>
            <span className="hidden text-[0.68rem] font-semibold text-cream/70 sm:block">{tx('Guest phone and staff screen, side by side', 'มือถือลูกค้าและจอพนักงาน ข้างกัน')}</span>
            <span className="sr-only">{tx(' (back to the start)', ' (กลับหน้าแรก)')}</span>
          </div>
        </Link>
        <div className="relative ml-auto flex items-center gap-2">
          <label className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 py-1 pr-1 pl-3 text-xs font-semibold text-cream/70">
            {tx('Table', 'โต๊ะ')}
            <select value={table} onChange={(e) => setTable(e.target.value)} className="rounded-full bg-white/10 px-2 py-1 font-bold text-cream outline-none">
              {TABLE_IDS.map((t) => <option key={t} value={t} className="text-ink">{t}</option>)}
            </select>
          </label>
          <LangToggle dark />
        </div>
      </header>

      {/* Phones: one pane at a time */}
      <nav className="shrink-0 lg:hidden" aria-label={tx('Screens', 'หน้าจอ')}>
      <div className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 px-3 py-2 lg:hidden" role="tablist">
        {(['guest', ...screens] as Pane[]).map((p) => (
          <button key={p} role="tab" aria-selected={mobilePane === p} onClick={() => { setMobilePane(p); if (p !== 'guest') showScreen(p); }}
            className={cx('flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold transition', mobilePane === p ? 'bg-cream text-ink' : 'text-cream/65 hover:bg-white/10')}>
            {(() => { const I = p === 'guest' ? Smartphone : screenIcon[p]; return <I className="size-4" aria-hidden />; })()}{p === 'guest' ? tx('Guest', 'ลูกค้า') : screenName[p]}
          </button>
        ))}
      </div>
      </nav>

      <main className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row lg:gap-5 lg:p-5">
        <aside className="no-scrollbar hidden w-[18.5rem] shrink-0 flex-col gap-4 overflow-y-auto lg:flex xl:w-80">
          <Guide steps={steps} step={step} go={go} tx={tx} />
          <ActivityFeed table={table} tx={tx} />
        </aside>

        <div className="shrink-0 lg:hidden"><CompactStep steps={steps} step={step} go={go} tx={tx} /></div>

        <section className={cx('min-h-0 flex-1 flex-col items-center lg:flex lg:flex-none', mobilePane === 'guest' ? 'flex' : 'hidden')} aria-label={tx('Guest phone', 'มือถือลูกค้า')}>
          <div className="mb-3 flex h-8 items-center"><Caption icon={Smartphone} title={tx('Guest’s phone', 'มือถือลูกค้า')} sub={`${tx('Table', 'โต๊ะ')} ${table.slice(1)}`} /></div>
          <Phone key={table} src={`/t/${table}`} title={tx('Guest phone', 'มือถือลูกค้า')} />
        </section>

        <section className={cx('min-h-0 min-w-0 flex-1 flex-col lg:flex', mobilePane !== 'guest' ? 'flex' : 'hidden')} aria-label={tx('Staff screen', 'จอพนักงาน')}>
          <div className="mb-3 flex h-8 items-center gap-2">
            <Caption icon={screenIcon[screen]} title={tx('Staff screen', 'จอพนักงาน')} sub={screenName[screen]} />
            <div role="tablist" className="ml-auto hidden rounded-full border border-white/10 bg-white/5 p-0.5 text-xs font-bold lg:flex">
              {screens.map((s) => (
                <button key={s} role="tab" aria-selected={screen === s} onClick={() => showScreen(s)}
                  className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition', screen === s ? 'bg-cream text-ink shadow' : 'text-cream/65 hover:text-cream')}>
                  {(() => { const I = screenIcon[s]; return <I className="size-3.5" aria-hidden />; })()}{screenName[s]}
                </button>
              ))}
            </div>
          </div>
          <Monitor>
            {screens.map((s) => seen.has(s) && <ScaledFrame key={s} src={`/${s}`} title={screenName[s]} hidden={screen !== s} />)}
          </Monitor>
        </section>
      </main>
    </div>
  );
}

function Guide({ steps, step, go, tx }: { steps: Step[]; step: number; go: (i: number) => void; tx: Tx }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[.04] p-4">
      <div className="flex items-center justify-between">
        <p className="text-[0.7rem] font-bold tracking-[0.2em] text-turmeric uppercase">{tx('Guided tour', 'ทัวร์นำชม')}</p>
        <p className="text-xs font-bold text-cream/50 tabular">{step + 1} / {steps.length}</p>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-saffron via-chili to-lotus transition-all duration-500" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
      </div>
      <ol className="mt-3 space-y-1">
        {steps.map((s, i) => {
          const active = i === step;
          const done = i < step;
          return (
            <li key={i}>
              <button onClick={() => go(i)} aria-current={active ? 'step' : undefined}
                className={cx('flex w-full gap-3 rounded-2xl p-2.5 text-left transition', active ? 'bg-white/10 ring-1 ring-saffron/50' : 'hover:bg-white/5')}>
                <span className={cx('grid size-8 shrink-0 place-items-center rounded-full text-sm transition',
                  active ? 'bg-gradient-to-br from-saffron to-chili shadow-[0_0_16px_rgba(232,163,61,.5)]' : done ? 'bg-leaf/80 font-bold text-white' : 'bg-white/10')}>
                  {done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <s.icon className="size-4" aria-hidden />}
                </span>
                <span className="min-w-0 self-center">
                  <span className={cx('block text-sm font-bold', active ? 'text-cream' : 'text-cream/70')}>{s.title}</span>
                  {active && <span className="mt-1 block text-xs leading-relaxed text-cream/70 animate-[fade-up_.35s_ease-out]">{s.body}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex gap-2">
        <button onClick={() => go(step - 1)} disabled={step === 0} className="btn flex-1 border border-white/15 py-2 text-sm text-cream hover:bg-white/10 disabled:opacity-40">← {tx('Back', 'ก่อนหน้า')}</button>
        <button onClick={() => go(step + 1)} disabled={step === steps.length - 1} className="btn btn-saffron flex-1 py-2 text-sm disabled:opacity-40">{tx('Next', 'ถัดไป')} →</button>
      </div>
    </div>
  );
}

function CompactStep({ steps, step, go, tx }: { steps: Step[]; step: number; go: (i: number) => void; tx: Tx }) {
  const s = steps[step];
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.05] p-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-saffron to-chili text-white"><s.icon className="size-5" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.65rem] font-bold tracking-widest text-turmeric uppercase">{tx('Step', 'ขั้นที่')} {step + 1}/{steps.length} · {s.title}</p>
        <p className="mt-0.5 text-xs leading-snug text-cream/75">{s.body}</p>
      </div>
      <div className="flex shrink-0 flex-col gap-1.5">
        <button onClick={() => go(step + 1)} disabled={step === steps.length - 1} className="btn btn-saffron size-9 p-0 disabled:opacity-40" aria-label={tx('Next', 'ถัดไป')}>→</button>
        <button onClick={() => go(step - 1)} disabled={step === 0} className="btn size-9 border border-white/15 p-0 text-cream disabled:opacity-40" aria-label={tx('Back', 'ก่อนหน้า')}>←</button>
      </div>
    </div>
  );
}

/** What the restaurant just did, straight from the realtime hub. */
function ActivityFeed({ table, tx }: { table: string; tx: Tx }) {
  const [events, setEvents] = useState<(LiveEvent & { key: number })[]>([]);
  const n = useRef(0);
  const mode = useLive(['kitchen', 'staff', 'admin', `table:${table}`], (e) => {
    if (['poll', 'hello', 'reconnected'].includes(e.type)) return;
    setEvents((x) => [{ ...e, key: ++n.current }, ...x].slice(0, 6));
  });
  const text = (e: LiveEvent): [LucideIcon, string] => {
    const t = e.tableId ?? '';
    switch (e.type) {
      case 'order.created': return [Receipt, tx(`New order from ${t}`, `ออเดอร์ใหม่จาก ${t}`)];
      case 'order.updated': return [Flame, tx(`Kitchen updated ${t}’s order`, `ครัวอัปเดตออเดอร์ ${t}`)];
      case 'order.served': return [UtensilsCrossed, tx(`Served at ${t}`, `เสิร์ฟที่ ${t}`)];
      case 'call.created': return [ConciergeBell, tx(`${t} called a waiter`, `${t} เรียกพนักงาน`)];
      case 'call.updated': return [Footprints, tx(`Waiter answered ${t}`, `พนักงานตอบ ${t}`)];
      case 'reward.won': return [RotateCw, tx(`${t} won a prize`, `${t} ได้รางวัล`)];
      case 'reward.redeemed': return [Gift, tx(`${t} used a reward`, `${t} ใช้รางวัล`)];
      case 'bill.created': return [CreditCard, tx(`${t} opened the bill`, `${t} เปิดบิล`)];
      case 'part.paid': return [CircleCheck, tx(`A share was paid at ${t}`, `จ่ายแล้วบางส่วนที่ ${t}`)];
      case 'bill.paid': return [PartyPopper, tx(`${t} paid in full`, `${t} จ่ายครบแล้ว`)];
      case 'review.created': return [Star, tx('New review', 'รีวิวใหม่')];
      case 'menu.updated': return [BookOpen, tx('Menu changed', 'เมนูเปลี่ยน')];
      case 'table.opened': return [Armchair, tx(`${t} sat down`, `${t} มีลูกค้า`)];
      case 'table.reset': return [Sparkles, tx(`${t} cleared`, `${t} เคลียร์โต๊ะแล้ว`)];
      case 'demo.reset': return [RotateCcw, tx('Demo data reset', 'รีเซ็ตเดโม')];
      default: return [Dot, e.type];
    }
  };
  return (
    <div className="flex min-h-[13rem] flex-1 flex-col rounded-3xl border border-white/10 bg-white/[.04] p-4">
      <div className="flex items-center justify-between">
        <p className="text-[0.7rem] font-bold tracking-[0.2em] text-turmeric uppercase">{tx('Live activity', 'กิจกรรมสด')}</p>
        <LiveBadge mode={mode} dark />
      </div>
      {!events.length ? (
        <p className="m-auto max-w-[14rem] py-6 text-center text-xs leading-relaxed text-cream/50">{tx('Everything that happens on any screen shows up here. Place an order to see one.', 'ทุกอย่างที่เกิดขึ้นในทุกจอจะแสดงที่นี่ ลองสั่งอาหารดู')}</p>
      ) : (
        <ul className="mt-3 space-y-1.5" aria-live="polite">
          {events.map((e) => {
            const [EvIcon, label] = text(e);
            return (
              <li key={e.key} className="flex items-center gap-2.5 rounded-xl bg-white/[.05] px-2.5 py-2 text-xs animate-[ticket-in_.5s_ease-out]">
                <EvIcon className="size-3.5 shrink-0 text-turmeric" aria-hidden />
                <span className="min-w-0 flex-1 truncate font-semibold">{label}</span>
                <span className="shrink-0 text-cream/45 tabular">{clock(e.at, true)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Caption({ icon: I, title, sub }: { icon: LucideIcon; title: string; sub: string }) {
  return (
    <p className="flex items-center gap-2 text-sm">
      <span className="grid size-7 place-items-center rounded-full bg-white/10" aria-hidden><I className="size-4" /></span>
      <span className="font-bold whitespace-nowrap">{title}</span>
      <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-cream/70">{sub}</span>
    </p>
  );
}

/** Measures the space an element is given. */
function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box] as const;
}

const PHONE_W = 390;
const PHONE_H = 844;
const BEZEL = 10;

/** An iPhone-sized page (390×844), scaled down as one piece to fit the space available. */
function Phone({ src, title }: { src: string; title: string }) {
  const [ref, box] = useBox<HTMLDivElement>();
  const scale = box.w && box.h ? Math.min(1, (box.h - BEZEL * 2) / PHONE_H, (box.w - BEZEL * 2) / PHONE_W) : 0;
  return (
    <div ref={ref} className="grid min-h-0 w-full flex-1 place-items-center lg:w-[clamp(15rem,23vw,22rem)] lg:place-items-start">
      {scale > 0 && (
        <div className="relative rounded-[2.6rem] bg-black shadow-[0_30px_80px_-20px_rgba(0,0,0,.8),0_0_0_1px_rgba(255,255,255,.08)]"
          style={{ width: PHONE_W * scale + BEZEL * 2, height: PHONE_H * scale + BEZEL * 2, padding: BEZEL }}>
          <div className="relative size-full overflow-hidden rounded-[2rem] bg-cream">
            <iframe title={title} src={src} className="absolute top-0 left-0 origin-top-left border-0"
              style={{ width: PHONE_W, height: PHONE_H, transform: `scale(${scale})` }} />
          </div>
        </div>
      )}
    </div>
  );
}

function Monitor({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-[1.4rem] border border-white/10 bg-[#0d0b10] p-2 shadow-[0_30px_80px_-30px_rgba(0,0,0,.9)]">
      <div className="flex shrink-0 items-center gap-1.5 px-2 pt-0.5 pb-2" aria-hidden>
        <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl bg-kds-bg">{children}</div>
    </div>
  );
}

/**
 * Lays a page out at a laptop width and scales it down to the frame, so it keeps its real layout.
 * Narrow frames (phones) show the page at its natural size instead, where its mobile layout applies.
 */
const SCREEN_W = 1024;
function ScaledFrame({ src, title, hidden }: { src: string; title: string; hidden: boolean }) {
  const [ref, box] = useBox<HTMLDivElement>();
  const scale = !box.w ? 0 : box.w < 640 ? 1 : Math.min(1, box.w / SCREEN_W);
  return (
    <div ref={ref} className={cx('absolute inset-0', hidden && 'invisible')}>
      {scale > 0 && (
        <iframe title={title} src={src} className="absolute top-0 left-0 origin-top-left border-0"
          style={{ width: box.w / scale, height: box.h / scale, transform: `scale(${scale})` }} />
      )}
    </div>
  );
}
