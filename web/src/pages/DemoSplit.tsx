import { useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Brush, ChartColumn, Check, ChefHat, CircleCheck, ConciergeBell, CreditCard, Dices, Flame, Footprints,
  Gift, PartyPopper, Receipt, RotateCcw, ShoppingBag, Smartphone, Star, Armchair, UtensilsCrossed, type LucideProps,
} from 'lucide-react';
import { Link } from 'react-router';
import { DEMO_PINS, TABLE_IDS } from '../../../shared/config';
import type { LiveEvent } from '../../../shared/types';
import { useLang } from '../lib/i18n';
import { useLive } from '../lib/realtime';
import { clock, cx } from '../lib/format';
import { savePin } from '../components/PinGate';
import { LangToggle, LiveBadge, Logo } from '../components/ui';

type Screen = 'kitchen' | 'staff' | 'admin';
type Pane = 'guest' | Screen;
type Tx = (en: string, th: string) => string;
type Icon = ComponentType<LucideProps>;
type Step = { icon: Icon; title: string; body: string; screen: Screen; pane: Pane };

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
    { icon: ShoppingBag, title: tx('Order on the phone', 'สั่งอาหารในมือถือ'), body: tx('Tap a dish, pick a spice level, then View cart, then Send to kitchen.', 'แตะเมนู เลือกระดับเผ็ด แล้วกด ดูตะกร้า และ ส่งเข้าครัว'), screen: 'kitchen', pane: 'guest' },
    { icon: Flame, title: tx('Cook it', 'ปรุงอาหาร'), body: tx('The ticket lands under New on the kitchen screen. Tap Start, then Ready, and watch the phone’s tracker move.', 'ตั๋วขึ้นช่อง ใหม่ ที่จอครัว กด เริ่มทำ แล้ว พร้อม ดูสถานะในมือถือเปลี่ยนตาม'), screen: 'kitchen', pane: 'kitchen' },
    { icon: ConciergeBell, title: tx('Serve it', 'เสิร์ฟ'), body: tx('On the waiter floor, tap Mark served. Then press Call a waiter on the phone and see it pop up here.', 'ที่หน้าพนักงาน กด เสิร์ฟแล้ว แล้วลองกด เรียกพนักงาน ในมือถือ'), screen: 'staff', pane: 'staff' },
    { icon: Dices, title: tx('Play while waiting', 'เล่นระหว่างรอ'), body: tx('On the phone, open While you wait and spin the wheel. The prize comes off the bill.', 'ในมือถือเปิด ระหว่างรอ แล้วหมุนวงล้อ รางวัลจะหักจากบิล'), screen: 'staff', pane: 'guest' },
    { icon: CreditCard, title: tx('Split & pay', 'แยกบิลและจ่าย'), body: tx('Open Bill, add a tip, split it, then pay by mock PromptPay or card 4242 4242 4242 4242.', 'เปิด บิล ใส่ทิป แยกบิล แล้วจ่ายด้วยพร้อมเพย์จำลองหรือบัตร 4242 4242 4242 4242'), screen: 'staff', pane: 'guest' },
    { icon: ChartColumn, title: tx('See the numbers', 'ดูตัวเลข'), body: tx('The owner dashboard already shows the sale. Open Menu, mark a dish Sold out and watch the phone.', 'แดชบอร์ดแสดงยอดขายแล้ว เปิด เมนู ตั้งเมนูเป็นหมด แล้วดูในมือถือ'), screen: 'admin', pane: 'admin' },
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
  const screenIcon: Record<Screen, Icon> = { kitchen: ChefHat, staff: ConciergeBell, admin: ChartColumn };
  const screens: Screen[] = ['kitchen', 'staff', 'admin'];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-porcelain text-ink">
      <header className="flex shrink-0 items-center gap-3 border-b-[5px] border-cobalt bg-navy px-4 py-2.5 text-white">
        <Link to="/" className="flex items-center gap-2.5">
          <Logo size={30} />
          <div className="leading-tight">
            <h1 className="block font-display text-lg font-semibold">{tx('Live demo', 'เดโมสด')}</h1>
            <span className="hidden text-xs text-white/70 sm:block">{tx('Guest phone and staff screen, side by side', 'มือถือลูกค้าและจอพนักงาน ข้างกัน')}</span>
            <span className="sr-only">{tx(' (back to the start)', ' (กลับหน้าแรก)')}</span>
          </div>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <label className="flex items-center gap-1.5 rounded-full bg-white/10 py-1 pr-1 pl-3 text-xs font-semibold text-white/80">
            {tx('Table', 'โต๊ะ')}
            <select value={table} onChange={(e) => setTable(e.target.value)} className="rounded-full bg-white px-2 py-1 font-semibold text-navy outline-none">
              {TABLE_IDS.map((t) => <option key={t} value={t} className="text-ink">{t}</option>)}
            </select>
          </label>
          <LangToggle dark />
        </div>
      </header>

      {/* Phones: one pane at a time */}
      <nav className="shrink-0 lg:hidden" aria-label={tx('Screens', 'หน้าจอ')}>
      <div className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-line bg-enamel px-3 py-2 lg:hidden" role="tablist">
        {(['guest', ...screens] as Pane[]).map((p) => {
          const I = p === 'guest' ? Smartphone : screenIcon[p];
          return (
            <button key={p} role="tab" aria-selected={mobilePane === p} onClick={() => { setMobilePane(p); if (p !== 'guest') showScreen(p); }}
              className={cx('chip shrink-0')} aria-pressed={mobilePane === p}>
              <I className="size-4" aria-hidden /> {p === 'guest' ? tx('Guest', 'ลูกค้า') : screenName[p]}
            </button>
          );
        })}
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
            <div role="tablist" className="ml-auto hidden rounded-full bg-sand p-0.5 text-xs font-semibold lg:flex">
              {screens.map((s) => {
                const I = screenIcon[s];
                return (
                  <button key={s} role="tab" aria-selected={screen === s} onClick={() => showScreen(s)}
                    className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition', screen === s ? 'bg-navy text-white' : 'text-cocoa hover:text-ink')}>
                    <I className="size-3.5" aria-hidden /> {screenName[s]}
                  </button>
                );
              })}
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
    <div className="rounded-3xl border border-line border-t-[5px] border-t-cobalt bg-enamel p-4 shadow-soft">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-lg font-semibold">{tx('Guided tour', 'ทัวร์นำชม')}</h2>
        <p className="text-xs font-semibold text-muted tabular">{tx('Step', 'ขั้นที่')} {step + 1} / {steps.length}</p>
      </div>
      <ol className="mt-3 space-y-1">
        {steps.map((s, i) => {
          const active = i === step;
          const done = i < step;
          const I = done ? Check : s.icon;
          return (
            <li key={i}>
              <button onClick={() => go(i)} aria-current={active ? 'step' : undefined}
                className={cx('flex w-full gap-3 rounded-2xl p-2.5 text-left transition', active ? 'bg-jade-soft' : 'hover:bg-sand')}>
                <span className={cx('grid size-8 shrink-0 place-items-center rounded-full border-[3px] transition',
                  active ? 'border-cobalt bg-cobalt text-white' : done ? 'border-jade-deep bg-jade-deep text-white' : 'border-line bg-white text-cocoa')}>
                  <I className="size-3.5" strokeWidth={2.2} aria-hidden />
                </span>
                <span className="min-w-0 self-center">
                  <span className={cx('block text-sm font-semibold', active ? 'text-navy' : 'text-cocoa')}>{s.title}</span>
                  {active && <span className="mt-1 block text-xs leading-relaxed text-cocoa animate-fade-up">{s.body}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex gap-2">
        <button onClick={() => go(step - 1)} disabled={step === 0} className="btn btn-ghost flex-1 py-2 text-sm"><ArrowLeft className="size-4" aria-hidden /> {tx('Back', 'ก่อนหน้า')}</button>
        <button onClick={() => go(step + 1)} disabled={step === steps.length - 1} className="btn btn-cobalt flex-1 py-2 text-sm">{tx('Next', 'ถัดไป')} <ArrowRight className="size-4" aria-hidden /></button>
      </div>
    </div>
  );
}

function CompactStep({ steps, step, go, tx }: { steps: Step[]; step: number; go: (i: number) => void; tx: Tx }) {
  const s = steps[step];
  const I = s.icon;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line border-l-[5px] border-l-cobalt bg-enamel p-3 shadow-soft">
      <span className="grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-cobalt text-cobalt"><I className="size-4.5" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-navy">{tx('Step', 'ขั้นที่')} {step + 1}/{steps.length}: {s.title}</p>
        <p className="mt-0.5 text-xs leading-snug text-cocoa">{s.body}</p>
      </div>
      <div className="flex shrink-0 flex-col gap-1.5">
        <button onClick={() => go(step + 1)} disabled={step === steps.length - 1} className="btn btn-cobalt size-9 p-0" aria-label={tx('Next', 'ถัดไป')}><ArrowRight className="size-4" aria-hidden /></button>
        <button onClick={() => go(step - 1)} disabled={step === 0} className="btn btn-ghost size-9 p-0" aria-label={tx('Back', 'ก่อนหน้า')}><ArrowLeft className="size-4" aria-hidden /></button>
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
  const text = (e: LiveEvent): [Icon, string] => {
    const t = e.tableId ?? '';
    switch (e.type) {
      case 'order.created': return [Receipt, tx(`New order from ${t}`, `ออเดอร์ใหม่จาก ${t}`)];
      case 'order.updated': return [Flame, tx(`Kitchen updated ${t}’s order`, `ครัวอัปเดตออเดอร์ ${t}`)];
      case 'order.served': return [UtensilsCrossed, tx(`Served at ${t}`, `เสิร์ฟที่ ${t}`)];
      case 'call.created': return [ConciergeBell, tx(`${t} called a waiter`, `${t} เรียกพนักงาน`)];
      case 'call.updated': return [Footprints, tx(`Waiter answered ${t}`, `พนักงานตอบ ${t}`)];
      case 'reward.won': return [Dices, tx(`${t} won a prize`, `${t} ได้รางวัล`)];
      case 'reward.redeemed': return [Gift, tx(`${t} used a reward`, `${t} ใช้รางวัล`)];
      case 'bill.created': return [CreditCard, tx(`${t} opened the bill`, `${t} เปิดบิล`)];
      case 'part.paid': return [CircleCheck, tx(`A share was paid at ${t}`, `จ่ายแล้วบางส่วนที่ ${t}`)];
      case 'bill.paid': return [PartyPopper, tx(`${t} paid in full`, `${t} จ่ายครบแล้ว`)];
      case 'review.created': return [Star, tx('New review', 'รีวิวใหม่')];
      case 'menu.updated': return [BookOpen, tx('Menu changed', 'เมนูเปลี่ยน')];
      case 'table.opened': return [Armchair, tx(`${t} sat down`, `${t} มีลูกค้า`)];
      case 'table.reset': return [Brush, tx(`${t} cleared`, `${t} เคลียร์โต๊ะแล้ว`)];
      case 'demo.reset': return [RotateCcw, tx('Demo data reset', 'รีเซ็ตเดโม')];
      default: return [Check, e.type];
    }
  };
  return (
    <div className="flex min-h-[13rem] flex-1 flex-col rounded-3xl border border-line bg-enamel p-4 shadow-soft">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">{tx('Live activity', 'กิจกรรมสด')}</h2>
        <LiveBadge mode={mode} />
      </div>
      {!events.length ? (
        <p className="m-auto max-w-[14rem] py-6 text-center text-xs leading-relaxed text-muted">{tx('Everything that happens on any screen shows up here. Place an order to see one.', 'ทุกอย่างที่เกิดขึ้นในทุกจอจะแสดงที่นี่ ลองสั่งอาหารดู')}</p>
      ) : (
        <ul className="mt-2 divide-y divide-line" aria-live="polite">
          {events.map((e) => {
            const [I, label] = text(e);
            return (
              <li key={e.key} className="ticket-in flex items-center gap-2.5 py-2 text-xs">
                <I className="size-4 shrink-0 text-cobalt" aria-hidden />
                <span className="min-w-0 flex-1 truncate font-semibold">{label}</span>
                <span className="shrink-0 text-muted tabular">{clock(e.at, true)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Caption({ icon: I, title, sub }: { icon: Icon; title: string; sub: string }) {
  return (
    <p className="flex items-center gap-2 text-sm">
      <span className="grid size-7 place-items-center rounded-full border-[2.5px] border-cobalt text-cobalt" aria-hidden><I className="size-3.5" /></span>
      <span className="font-semibold whitespace-nowrap">{title}</span>
      <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-cocoa">{sub}</span>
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
        <div className="relative rounded-[2.6rem] bg-navy shadow-[0_24px_50px_-24px_rgb(22_34_74/.7)]"
          style={{ width: PHONE_W * scale + BEZEL * 2, height: PHONE_H * scale + BEZEL * 2, padding: BEZEL }}>
          <div className="relative size-full overflow-hidden rounded-[2rem] bg-porcelain">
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
    <div className="flex min-h-0 flex-1 flex-col rounded-[1.4rem] bg-steel-dark p-2 shadow-[0_24px_50px_-28px_rgb(22_34_74/.8)]">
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
