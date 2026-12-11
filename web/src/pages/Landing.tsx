import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode, type Ref } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight, ChartColumn, ChefHat, Columns2, ConciergeBell, CreditCard, Database, KeyRound, Play, RadioTower, RotateCcw, Smartphone, Zap,
  type LucideProps,
} from 'lucide-react';
import { DEMO_PINS, TABLE_IDS, TEST_CARD } from '../../../shared/config';
import { endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { baht, cx } from '../lib/format';
import { FlowerBand, FoodArt, LangToggle, Logo, Spinner, useToast } from '../components/ui';

type Tx = (en: string, th: string) => string;
function useTx(): Tx {
  const { lang } = useLang();
  return (en, th) => (lang === 'th' ? th : en);
}

/** The looping story the carrier tells: 0 sent, 1 cooking, 2 ready on the floor, 3 the sale lands. */
function useOrderLoop(ms = 2400) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((x) => x + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
  return { phase: t % 4, round: Math.floor(t / 4) };
}

const FALLBACK_DISHES = [
  { id: 'a', color: '#E07B3C', name: { en: 'Butter Chicken Panang', th: 'พะแนงไก่บัตเตอร์' }, price: 299 },
  { id: 'b', color: '#F0B35A', name: { en: 'Mango Lassi', th: 'ลัสซี่มะม่วง' }, price: 119 },
  { id: 'c', color: '#D9672E', name: { en: 'Pad Thai Makhani', th: 'ผัดไทยมาคานี' }, price: 279 },
];
type Dish = (typeof FALLBACK_DISHES)[number];

export default function Landing() {
  const loop = useOrderLoop();
  const menu = useQuery({ queryKey: ['menu'], queryFn: endpoints.menu, staleTime: 60_000 });
  const items = (menu.data?.items ?? []).filter((i) => i.kind === 'item' && !i.hidden && i.available);
  const popular = [...items.filter((i) => i.popular), ...items.filter((i) => !i.popular)].slice(0, 3);
  const dishes: Dish[] = popular.length === 3 ? popular : FALLBACK_DISHES;
  const dish = dishes[loop.round % dishes.length];

  return (
    <div className="min-h-dvh overflow-x-clip bg-porcelain text-ink">
      <Carrier phase={loop.phase} dishes={dishes} dish={dish} />
      <Base />
      <Tour />
      <Footer />
    </div>
  );
}

// ── The carrier: handle and rails, the lid, four tiers ──────────────────────
function Carrier({ phase, dishes, dish }: { phase: number; dishes: Dish[]; dish: Dish }) {
  const tx = useTx();
  const frame = useRef<HTMLDivElement>(null);
  const r0 = useRef<HTMLDivElement>(null);
  const r1 = useRef<HTMLDivElement>(null);
  const r2 = useRef<HTMLDivElement>(null);
  const r3 = useRef<HTMLDivElement>(null);
  const [tops, setTops] = useState<number[]>([]);

  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setTops([r0, r1, r2, r3].map((r) => (r.current ? r.current.offsetTop + 46 : 0)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-2 pt-6 sm:px-5 sm:pt-8">
      <div ref={frame} className="relative px-4 pb-10 sm:px-7">
        {/* Handle and side rails: one steel frame */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-4 bottom-0 rounded-t-[2.75rem] border-[9px] border-b-0 border-[#a3aab1] shadow-[inset_0_2px_0_rgb(255_255_255/.5)]" />
        {/* The grip carries the name */}
        <Link to="/" aria-label="Baan Saffron" className="absolute top-[1.28rem] left-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-navy py-1.5 pr-4 pl-2 text-white shadow-[0_6px_14px_-6px_rgb(22_34_74/.8),inset_0_1px_0_rgb(255_255_255/.2)]">
          <Logo size={28} />
          <span className="font-display text-base leading-none font-semibold whitespace-nowrap sm:text-lg">Baan Saffron</span>
        </Link>

        {/* The order riding down the right rail */}
        {tops.length === 4 && (
          <span aria-hidden className="absolute top-0 -right-[7px] z-20 size-[23px] rounded-full border-[4px] border-white bg-tomato shadow-[0_3px_8px_rgb(22_34_74/.45)] transition-transform duration-[900ms] ease-[cubic-bezier(.16,1,.3,1)]"
            style={{ transform: `translateY(${tops[phase] - 11}px)` }} />
        )}

        <nav className="relative z-10 flex items-center gap-2 pt-12 pb-4 sm:pt-11 sm:pb-5" aria-label={tx('Site', 'เว็บไซต์')}>
          <span className="hidden items-center gap-2 pl-2 text-xs font-medium text-muted sm:flex">
            <span className="size-2 rounded-full bg-jade-deep" /> {tx('Live demo · pretend payments', 'เดโมสด · การจ่ายเงินจำลอง')}
          </span>
          <div className="ml-auto flex items-center gap-2 pr-1">
            <Link to="/demo" className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-cocoa transition hover:bg-sand hover:text-ink">
              <Columns2 className="size-4" aria-hidden />
              <span className="hidden sm:inline">{tx('Split view', 'แบ่งจอ')}</span>
              <span className="sm:hidden">{tx('Demo', 'เดโม')}</span>
            </Link>
            <LangToggle />
          </div>
        </nav>

        <Lid />

        <div className="mt-3 space-y-3">
          <Tier tierRef={r0} n={1} lit={phase === 0} tone="guest" title={tx('Guest at the table', 'ลูกค้าที่โต๊ะ')} to="/t/T3" pin={null}
            body={tx('Scan the table’s QR code and the menu opens in English or Thai. The whole table shares one cart; then track the order, play a game while you wait, split the bill and pay.', 'สแกน QR ที่โต๊ะ เมนูเปิดเป็นภาษาไทยหรืออังกฤษ ทั้งโต๊ะใช้ตะกร้าเดียวกัน ติดตามออเดอร์ เล่นเกมระหว่างรอ แยกบิลและจ่าย')}
            open={tx('Order as Table 3', 'สั่งในฐานะโต๊ะ 3')}>
            <GuestScreen phase={phase} dishes={dishes} dish={dish} />
          </Tier>
          <Tier tierRef={r1} n={2} lit={phase === 1} tone="kitchen" title={tx('The kitchen', 'ครัว')} to="/kitchen" pin={DEMO_PINS.kitchen}
            body={tx('Tickets land with a chime. Cooks tap Start, then Ready, and the timer turns yellow at 10 minutes and red at 15.', 'ตั๋วเข้าพร้อมเสียง กด เริ่มทำ แล้ว พร้อม ตัวจับเวลาเป็นสีเหลืองที่ 10 นาที แดงที่ 15')}
            open={tx('Open the kitchen display', 'เปิดจอครัว')}>
            <KitchenScreen phase={phase} dish={dish} />
          </Tier>
          <Tier tierRef={r2} n={3} lit={phase === 2} tone="floor" title={tx('The floor', 'หน้าร้าน')} to="/staff" pin={DEMO_PINS.staff}
            body={tx('Waiters see every table at a glance, each call for water or the bill, and which dishes are ready to carry out.', 'พนักงานเห็นทุกโต๊ะในจอเดียว การเรียกขอน้ำหรือเช็กบิล และอาหารที่พร้อมเสิร์ฟ')}
            open={tx('Open the waiter floor', 'เปิดหน้าพนักงาน')}>
            <FloorScreen phase={phase} />
          </Tier>
          <Tier tierRef={r3} n={4} lit={phase === 3} tone="owner" title={tx('The owner', 'เจ้าของร้าน')} to="/admin" pin={DEMO_PINS.admin}
            body={tx('Sales, top dishes, prep times and reviews. Mark a dish sold out and it disappears from every phone at once.', 'ยอดขาย เมนูขายดี เวลาเตรียม และรีวิว ตั้งเมนูเป็นหมดแล้วหายจากทุกมือถือทันที')}
            open={tx('Open the owner console', 'เปิดหน้าจอเจ้าของร้าน')}>
            <OwnerScreen phase={phase} dish={dish} />
          </Tier>
        </div>
      </div>
    </div>
  );
}

function Lid() {
  const tx = useTx();
  const navigate = useNavigate();
  const [table, setTable] = useState('T3');
  const n = table.slice(1);
  return (
    <header className="tier overflow-hidden bg-enamel" style={{ '--rim': 'var(--color-cobalt)' } as CSSProperties}>
      <FlowerBand petal="#C8322B" leaf="#2C7A5F" centre="#F2B43C" className="mt-4 opacity-80" />
      <div className="px-5 pt-6 pb-9 sm:px-10 sm:pt-8 sm:pb-11 lg:px-14">
        <h1 className="font-display text-[2.85rem] leading-[0.98] font-bold tracking-[-0.02em] text-navy sm:text-[4.4rem] lg:text-[5.4rem]">
          {tx('One order.', 'สั่งครั้งเดียว')}<br />
          {tx('Four screens.', 'สี่หน้าจอ')}<br />
          <span className="text-tomato">{tx('All live.', 'เห็นพร้อมกัน')}</span>
        </h1>
        <div className="mt-7 grid gap-8 lg:mt-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-end lg:gap-14">
          <p className="max-w-[34rem] text-lg leading-relaxed text-cocoa">
            {tx(
              'Baan Saffron is a working restaurant system you can try right now. Order from a table, and the kitchen, the waiter and the owner see it in the same second.',
              'บ้านแซฟฟรอนคือระบบร้านอาหารที่ใช้งานได้จริง ลองได้เลยตอนนี้ สั่งจากโต๊ะ แล้วครัว พนักงาน และเจ้าของร้านเห็นในวินาทีเดียวกัน',
            )}
          </p>
          <form onSubmit={(e) => { e.preventDefault(); navigate(`/t/${table}`); }}>
            <fieldset>
              <legend className="mb-2.5 text-sm font-semibold text-ink">{tx('Pick a table to sit at', 'เลือกโต๊ะที่จะนั่ง')}</legend>
              <div role="radiogroup" aria-label={tx('Table', 'โต๊ะ')} className="grid grid-cols-5 gap-2">
                {TABLE_IDS.map((t) => {
                  const on = t === table;
                  return (
                    <button key={t} type="button" role="radio" aria-checked={on} aria-label={tx(`Table ${t.slice(1)}`, `โต๊ะ ${t.slice(1)}`)} onClick={() => setTable(t)}
                      className={cx('grid h-11 place-items-center rounded-full border-[3px] font-display text-base font-semibold transition',
                        on ? 'border-cobalt bg-cobalt text-white shadow-[inset_0_1px_0_rgb(255_255_255/.25)]' : 'border-line bg-white text-cocoa hover:border-cobalt hover:text-cobalt')}>
                      {t.slice(1)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button type="submit" className="btn btn-primary px-6 py-3.5 text-base">
                {tx(`Sit at Table ${n} and order`, `นั่งโต๊ะ ${n} แล้วสั่งอาหาร`)} <ArrowRight className="size-4.5" aria-hidden />
              </button>
              <Link to="/demo" className="btn btn-ghost px-5 py-3.5 text-base">
                <Play className="size-4" aria-hidden /> {tx('Watch an order flow', 'ดูออเดอร์วิ่ง')}
              </Link>
            </div>
            <p className="mt-3 text-xs text-muted">{tx('No sign-up. Nothing is really charged.', 'ไม่ต้องสมัคร ไม่มีการเก็บเงินจริง')}</p>
          </form>
        </div>
      </div>
    </header>
  );
}

type Tone = 'guest' | 'kitchen' | 'floor' | 'owner';
const TONES: Record<Tone, { body: string; rim: string; text: string; sub: string; band: [string, string, string]; icon: ComponentType<LucideProps>; link: string }> = {
  guest: { body: '#9ED3C1', rim: '#1F3F8F', text: 'text-navy', sub: 'text-navy/80', band: ['#C8322B', '#1F3F8F', '#F2B43C'], icon: Smartphone, link: 'bg-navy text-white hover:bg-cobalt-deep' },
  kitchen: { body: '#1F3F8F', rim: '#12245A', text: 'text-white', sub: 'text-white/80', band: ['#FFFFFF', '#9ED3C1', '#F2B43C'], icon: ChefHat, link: 'bg-white text-navy hover:bg-jade-soft' },
  floor: { body: '#C8322B', rim: '#12245A', text: 'text-white', sub: 'text-white/85', band: ['#F2B43C', '#FFFFFF', '#12245A'], icon: ConciergeBell, link: 'bg-white text-navy hover:bg-marigold-soft' },
  owner: { body: '#F2B43C', rim: '#1F3F8F', text: 'text-navy', sub: 'text-navy/80', band: ['#C8322B', '#1F3F8F', '#FFFFFF'], icon: ChartColumn, link: 'bg-navy text-white hover:bg-cobalt-deep' },
};

function Tier({ tierRef, n, tone, title, body, to, pin, open, lit, children }: {
  tierRef: Ref<HTMLDivElement>; n: number; tone: Tone; title: string; body: string; to: string; pin: string | null; open: string; lit: boolean; children: ReactNode;
}) {
  const tx = useTx();
  const s = TONES[tone];
  const Icon = s.icon;
  return (
    <div ref={tierRef} className="relative">
      <span aria-hidden className="clip -left-4 w-[1.45rem] sm:-left-7 sm:w-[2.2rem]" />
      <span aria-hidden className="clip -right-4 w-[1.45rem] sm:-right-7 sm:w-[2.2rem]" />
      <section className={cx('tier overflow-hidden', s.text)} style={{ background: s.body, '--rim': s.rim } as CSSProperties} aria-labelledby={`tier-${n}`}>
        <FlowerBand petal={s.band[0]} leaf={s.band[1]} centre={s.band[2]} className="mt-4 opacity-70" />
        <div className="grid gap-7 px-5 pt-5 pb-8 sm:px-10 sm:pb-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-12 lg:px-14">
          <div>
            <div className="flex items-center gap-3">
              <span className={cx('grid size-11 place-items-center rounded-full border-[3px] font-display text-lg font-semibold transition-colors duration-500',
                lit ? 'border-white bg-tomato text-white' : 'border-current/30 bg-white/25')}>{n}</span>
              <Icon className="size-5 opacity-80" aria-hidden />
              <span className={cx('text-sm font-semibold', s.sub)}>{pin ? `PIN ${pin}` : tx('No PIN needed', 'ไม่ต้องใช้ PIN')}</span>
            </div>
            <h2 id={`tier-${n}`} className="mt-4 font-display text-[2rem] leading-tight font-semibold sm:text-[2.5rem]">{title}</h2>
            <p className={cx('mt-2 max-w-md leading-relaxed', s.sub)}>{body}</p>
            <Link to={to} className={cx('mt-5 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition', s.link)}>
              {open} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div aria-hidden>{children}</div>
        </div>
      </section>
    </div>
  );
}

// ── The four previews, driven by the loop ───────────────────────────────────
function Window({ label, dark = false, children }: { label: string; dark?: boolean; children: ReactNode }) {
  return (
    <div className={cx('overflow-hidden rounded-2xl shadow-[0_14px_30px_-16px_rgb(22_34_74/.6)]', dark ? 'bg-kds-bg text-kds-text ring-1 ring-white/10' : 'bg-white text-ink ring-1 ring-navy/10')}>
      <div className={cx('flex items-center gap-2 border-b px-4 py-2 text-[0.7rem] font-semibold', dark ? 'border-white/10 text-kds-dim' : 'border-line text-muted')}>
        <span className="size-1.5 rounded-full bg-emerald-500" /> {label}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function GuestScreen({ phase, dishes, dish }: { phase: number; dishes: Dish[]; dish: Dish }) {
  const tx = useTx();
  const { L } = useLang();
  const steps = [tx('Received', 'รับแล้ว'), tx('Preparing', 'กำลังทำ'), tx('Ready', 'พร้อม')];
  return (
    <Window label={tx('Table 3 · menu', 'โต๊ะ 3 · เมนู')}>
      <ul className="space-y-2">
        {dishes.map((d) => {
          const on = d.id === dish.id;
          return (
            <li key={d.id} className={cx('flex items-center gap-3 rounded-xl p-1.5 transition-colors duration-500', on && phase === 0 && 'bg-jade-soft')}>
              <FoodArt item={d} size="sm" className="size-12 rounded-xl" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{L(d.name)}</span>
                <span className="block text-xs text-muted tabular">{baht(d.price)}</span>
              </span>
              <span className={cx('grid size-8 place-items-center rounded-full text-base font-semibold', on ? 'bg-tomato text-white' : 'bg-sand text-cocoa')}>{on && phase > 0 ? '1' : '+'}</span>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 rounded-xl bg-porcelain p-3">
        {phase === 0 ? (
          <p className="text-center text-sm font-semibold text-tomato">{tx('Sending to the kitchen…', 'กำลังส่งเข้าครัว…')}</p>
        ) : (
          <div className="flex gap-1.5">
            {steps.map((s, i) => (
              <div key={s} className="flex-1">
                <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-jade-deep transition-all duration-700" style={{ width: phase > i ? '100%' : '0%' }} /></div>
                <p className={cx('mt-1 text-center text-[0.68rem] font-semibold', phase > i ? 'text-jade-deep' : 'text-muted')}>{s}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </Window>
  );
}

function KitchenScreen({ phase, dish }: { phase: number; dish: Dish }) {
  const tx = useTx();
  const { L } = useLang();
  const status = [
    null,
    { t: tx('Cooking', 'กำลังทำ'), c: 'bg-orange-400 text-orange-950', b: 'border-orange-400' },
    { t: tx('Ready', 'พร้อม'), c: 'bg-emerald-400 text-emerald-950', b: 'border-emerald-400' },
    { t: tx('Served', 'เสิร์ฟแล้ว'), c: 'bg-white/15 text-kds-text', b: 'border-kds-line' },
  ][phase];
  return (
    <Window label={tx('Kitchen display · live', 'จอครัว · สด')} dark>
      <div className="grid min-h-[9.5rem] grid-cols-[1fr_auto] gap-3">
        {status ? (
          <div key={dish.id} className={cx('ticket-in rounded-xl border-2 bg-kds-card p-3 transition-colors duration-500', status.b)}>
            <div className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-lg bg-kds-text font-display text-base font-bold text-kds-bg">T3</span>
              <span className="text-xs font-semibold text-kds-dim tabular">{tx('2 min', '2 นาที')}</span>
              <span className={cx('ml-auto rounded-full px-2.5 py-0.5 text-[0.68rem] font-bold uppercase transition-colors', status.c)}>{status.t}</span>
            </div>
            <p className="mt-2.5 text-sm font-semibold">1× {L(dish.name)}</p>
            <p className="text-xs font-semibold text-orange-300">{tx('Thai hot', 'เผ็ดแบบไทย')}</p>
          </div>
        ) : (
          <div className="grid place-items-center rounded-xl border border-dashed border-white/15 text-xs text-kds-dim">{tx('Listening for orders…', 'รอออเดอร์…')}</div>
        )}
        <div className="flex w-24 flex-col gap-2">
          {['T5', 'T8'].map((t, i) => (
            <div key={t} className="rounded-lg border border-kds-line bg-kds-card px-2 py-1.5 text-[0.7rem]">
              <span className="font-bold">{t}</span> <span className="text-kds-dim tabular">{i ? '11' : '6'} {tx('min', 'นาที')}</span>
              <div className={cx('mt-1 h-1 rounded-full', i ? 'bg-warn' : 'bg-ok')} />
            </div>
          ))}
        </div>
      </div>
    </Window>
  );
}

function FloorScreen({ phase }: { phase: number }) {
  const tx = useTx();
  const base: Record<string, string> = { T1: 'seated', T2: 'free', T4: 'seated', T5: 'bill', T6: 'free', T7: 'seated', T8: 'seated', T9: 'free', T10: 'free' };
  const t3 = phase === 2 ? 'ready' : phase === 3 ? 'served' : 'seated';
  const style: Record<string, string> = {
    free: 'border-dashed border-line text-muted bg-white',
    seated: 'border-line bg-white text-ink',
    bill: 'border-tomato bg-white text-tomato',
    ready: 'border-marigold bg-marigold-soft text-navy',
    served: 'border-jade-deep bg-jade-soft text-navy',
  };
  const label: Record<string, string> = { free: tx('Free', 'ว่าง'), seated: tx('Seated', 'มีลูกค้า'), bill: tx('Bill', 'เช็กบิล'), ready: tx('Ready', 'พร้อมเสิร์ฟ'), served: tx('Served', 'เสิร์ฟแล้ว') };
  return (
    <Window label={tx('Waiter floor · 10 tables', 'หน้าร้าน · 10 โต๊ะ')}>
      <div className="grid grid-cols-5 gap-2">
        {TABLE_IDS.map((t) => {
          const s = t === 'T3' ? t3 : base[t];
          return (
            <div key={t} className={cx('rounded-xl border-2 px-1 py-2 text-center transition-colors duration-500', style[s])}>
              <p className="font-display text-sm font-semibold">{t}</p>
              <p className="truncate text-[0.62rem] font-semibold">{label[s]}</p>
            </div>
          );
        })}
      </div>
      <p className={cx('mt-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors duration-500', phase === 2 ? 'bg-navy text-white' : 'bg-porcelain text-muted')}>
        {phase === 2 ? tx('T3 is ready to carry out', 'T3 พร้อมเสิร์ฟ') : phase === 3 ? tx('T3 served', 'T3 เสิร์ฟแล้ว') : tx('Nothing waiting at the pass', 'ไม่มีอาหารรอเสิร์ฟ')}
      </p>
    </Window>
  );
}

function OwnerScreen({ phase, dish }: { phase: number; dish: Dish }) {
  const tx = useTx();
  const rows = [
    { t: 'T5', a: 540, w: tx('12 min ago', '12 นาทีก่อน') },
    { t: 'T1', a: 1180, w: tx('25 min ago', '25 นาทีก่อน') },
    { t: 'T8', a: 365, w: tx('41 min ago', '41 นาทีก่อน') },
  ];
  const landed = phase === 3;
  return (
    <Window label={tx('Owner console · today', 'หน้าจอเจ้าของ · วันนี้')}>
      <div className="flex items-baseline justify-between border-b border-line pb-2">
        <span className="text-sm font-semibold text-muted">{tx('Sales so far', 'ยอดขายถึงตอนนี้')}</span>
        <span className="font-display text-xl font-semibold tabular">{baht(18420 + (landed ? dish.price : 0))}</span>
      </div>
      <ul className="mt-1 text-sm">
        {landed && (
          <li className="ticket-in flex items-center justify-between rounded-lg bg-marigold-soft px-2 py-1.5 font-semibold">
            <span>T3 · {tx('just now', 'เมื่อสักครู่')}</span><span className="tabular">+{baht(dish.price)}</span>
          </li>
        )}
        {rows.slice(0, landed ? 2 : 3).map((r) => (
          <li key={r.t} className="flex items-center justify-between px-2 py-1.5 text-cocoa">
            <span>{r.t} · {r.w}</span><span className="tabular">{baht(r.a)}</span>
          </li>
        ))}
      </ul>
    </Window>
  );
}

// ── The base plate: how it is built ─────────────────────────────────────────
function Base() {
  const tx = useTx();
  const spec: [string, string][] = [
    [tx('under 1 s', 'ไม่ถึง 1 วิ'), tx('from the guest’s tap to the kitchen screen', 'จากลูกค้ากดสั่งถึงจอครัว')],
    ['28', tx('dishes and combos, each in English and Thai', 'เมนูและคอมโบ ทั้งไทยและอังกฤษ')],
    [tx('every 3 s', 'ทุก 3 วิ'), tx('screens poll instead if a WebSocket drops', 'จอจะดึงข้อมูลเองถ้า WebSocket หลุด')],
    ['฿0', tx('a month, on Cloudflare’s free tier', 'ต่อเดือน บนแพ็กเกจฟรีของ Cloudflare')],
  ];
  return (
    <section className="steel-plate px-4 py-16 text-white sm:py-20" aria-labelledby="built">
      <div className="mx-auto max-w-6xl sm:px-5">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16">
          <div>
            <h2 id="built" className="font-display text-[2.2rem] leading-tight font-semibold sm:text-5xl">{tx('One Worker decides. One hub tells every screen.', 'Worker ตัดสินใจ Hub บอกทุกจอ')}</h2>
            <p className="mt-4 max-w-md leading-relaxed text-white/75">
              {tx('Every tap goes to a Cloudflare Worker that checks prices, rules and PINs and writes to D1. A Durable Object then pushes the change to every open screen over WebSockets.',
                'ทุกการกดส่งไปที่ Cloudflare Worker ซึ่งตรวจราคา กฎ และ PIN แล้วบันทึกลง D1 จากนั้น Durable Object ส่งการเปลี่ยนแปลงไปยังทุกจอผ่าน WebSocket')}
            </p>
            <dl className="mt-8 divide-y divide-white/15 border-y border-white/15">
              {spec.map(([v, l]) => (
                <div key={l} className="flex items-baseline gap-4 py-3">
                  <dt className="w-28 shrink-0 font-display text-xl font-semibold text-marigold tabular">{v}</dt>
                  <dd className="text-sm text-white/80">{l}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-xs leading-relaxed text-white/60">React 19 · Vite · Tailwind · Cloudflare Pages · Workers (Hono) · D1 · Durable Objects</p>
          </div>
          <div className="self-center rounded-3xl bg-white/[.06] p-3 ring-1 ring-white/10 sm:p-5">
            <Diagram vertical={false} className="hidden md:block" />
            <Diagram vertical className="mx-auto max-w-sm md:hidden" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Architecture map: enamel nodes on the steel plate, packets moving along the links. */
function Diagram({ vertical, className }: { vertical: boolean; className: string }) {
  const tx = useTx();
  const labels = {
    guest: [tx('Guest phones', 'มือถือลูกค้า'), '/t/T3'],
    staff: [tx('Staff screens', 'จอพนักงาน'), tx('kitchen · floor · owner', 'ครัว · หน้าร้าน · เจ้าของ')],
    worker: ['Worker API', tx('prices · rules · PINs', 'ราคา · กฎ · PIN')],
    hub: ['Durable Object', tx('WebSocket push', 'ส่งผ่าน WebSocket')],
    db: ['D1 SQLite', tx('orders · bills · menu', 'ออเดอร์ · บิล · เมนู')],
  } as const;
  const W = vertical ? 360 : 760;
  const H = vertical ? 480 : 320;
  const pos = vertical
    ? { guest: [95, 60], staff: [265, 60], worker: [180, 240], hub: [95, 420], db: [265, 420] }
    : { guest: [100, 90], staff: [100, 250], worker: [380, 170], hub: [640, 90], db: [640, 250] };
  const icon = { guest: Smartphone, staff: ChefHat, worker: Zap, hub: RadioTower, db: Database } as const;
  const rim = { guest: '#9ED3C1', staff: '#9ED3C1', worker: '#F2B43C', hub: '#C8322B', db: '#1F3F8F' } as const;
  const paths = vertical
    ? [
      { d: 'M95 94 C 95 160, 180 150, 180 206', c: '#F2B43C' },
      { d: 'M265 94 C 265 160, 180 150, 180 206', c: '#F2B43C' },
      { d: 'M180 274 C 180 340, 95 330, 95 386', c: '#C8322B' },
      { d: 'M180 274 C 180 340, 265 330, 265 386', c: '#9ED3C1' },
    ]
    : [
      { d: 'M180 90 C 260 90, 250 170, 300 170', c: '#F2B43C' },
      { d: 'M180 250 C 260 250, 250 170, 300 170', c: '#F2B43C' },
      { d: 'M460 170 C 520 170, 510 90, 560 90', c: '#C8322B' },
      { d: 'M460 170 C 520 170, 510 250, 560 250', c: '#9ED3C1' },
      { d: 'M640 56 C 640 10, 100 10, 100 56', c: '#C8322B' },
    ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cx('w-full', className)} role="img"
      aria-label={tx('Guests and staff send requests to a Cloudflare Worker, which writes D1 and pushes events through a Durable Object to every screen.', 'ลูกค้าและพนักงานส่งคำขอไปยัง Worker ซึ่งบันทึก D1 และส่งเหตุการณ์ผ่าน Durable Object ไปยังทุกจอ')}>
      {paths.map((p, i) => (
        <g key={i}>
          <path d={p.d} fill="none" stroke={p.c} strokeOpacity=".55" strokeWidth="2" strokeDasharray="5 7" />
          <circle r="5" fill={p.c}><animateMotion dur={`${2.4 + i * 0.4}s`} repeatCount="indefinite" path={p.d} /></circle>
        </g>
      ))}
      {(Object.keys(pos) as (keyof typeof pos)[]).map((k) => {
        const [x, y] = pos[k];
        const I = icon[k];
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <rect x="-80" y="-34" width="160" height="68" rx="20" fill="#fff" stroke={rim[k]} strokeWidth="5" />
            <I x={-64} y={-12} width={24} height={24} color="#16224A" strokeWidth={1.8} />
            <text x="-30" y="-4" fill="#16224A" fontSize="14" fontWeight="600" fontFamily="Kanit, sans-serif">{labels[k][0]}</text>
            <text x="-30" y="14" fill="#59627D" fontSize="10.5" fontFamily="'Anuphan Variable', sans-serif">{labels[k][1]}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ── Follow one order ────────────────────────────────────────────────────────
function Tour() {
  const tx = useTx();
  const steps: [string, string][] = [
    [tx('Order', 'สั่ง'), tx('As Table 3, add Butter Chicken Panang (pick a spice level) and a Thai Tea Masala Chai, then send it to the kitchen.', 'ในโต๊ะ 3 เพิ่มแกงพะแนงไก่บัตเตอร์ (เลือกระดับเผ็ด) และชาไทยมาซาลา แล้วกดส่งเข้าครัว')],
    [tx('Cook', 'ปรุง'), tx('The ticket appears on the kitchen display within a second, with a chime. Tap Start, then Ready.', 'ตั๋วขึ้นจอครัวภายในหนึ่งวินาทีพร้อมเสียง กด เริ่มทำ แล้ว พร้อม')],
    [tx('Track', 'ติดตาม'), tx('The guest’s tracker moves from Received to Preparing to Ready by itself.', 'หน้าลูกค้าเปลี่ยนสถานะ รับแล้ว → กำลังทำ → พร้อม เอง')],
    [tx('Serve', 'เสิร์ฟ'), tx('On the waiter floor, mark it Served. Try Call a waiter from the phone too.', 'ที่หน้าพนักงาน กด เสิร์ฟแล้ว และลองกด เรียกพนักงาน จากมือถือ')],
    [tx('Play', 'เล่น'), tx('Spin the wheel under While you wait to win a coupon that comes off the bill.', 'หมุนวงล้อใน ระหว่างรอ รับคูปองใช้กับบิล')],
    [tx('Pay', 'จ่าย'), tx('Split the bill by items, add a tip, then pay one share by pretend PromptPay and one by test card.', 'แยกบิลตามรายการ ใส่ทิป จ่ายส่วนหนึ่งด้วยพร้อมเพย์จำลอง อีกส่วนด้วยบัตรทดสอบ')],
    [tx('Close', 'ปิดงาน'), tx('Print the receipt, leave a review, and watch the sale land on the owner console.', 'พิมพ์ใบเสร็จ ให้รีวิว แล้วดูยอดขายขึ้นหน้าจอเจ้าของร้าน')],
  ];
  return (
    <section className="px-4 py-16 sm:py-24" aria-labelledby="walk">
      <div className="mx-auto grid max-w-6xl gap-12 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-16">
        <div className="lg:sticky lg:top-10 lg:self-start">
          <h2 id="walk" className="font-display text-[2.2rem] leading-tight font-semibold sm:text-5xl">{tx('Follow one order from table to till.', 'ตามออเดอร์หนึ่งจากโต๊ะถึงแคชเชียร์')}</h2>
          <p className="mt-4 max-w-md leading-relaxed text-cocoa">{tx('Open the split view to see the guest’s phone and a staff screen side by side, or use two devices.', 'เปิดมุมมองแบ่งจอเพื่อดูมือถือลูกค้ากับจอพนักงานข้างกัน หรือใช้สองเครื่อง')}</p>
          <Link to="/demo" className="btn btn-cobalt mt-6 px-6 py-3.5"><Columns2 className="size-4.5" aria-hidden /> {tx('Open the split view', 'เปิดมุมมองแบ่งจอ')}</Link>
          <Keys />
          <ResetDemo />
        </div>
        <ol className="divide-y divide-line border-y border-line">
          {steps.map(([h, b], i) => (
            <li key={h} className="flex gap-5 py-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-cobalt bg-white font-display text-base font-semibold text-cobalt tabular">{i + 1}</span>
              <div>
                <h3 className="font-display text-xl font-semibold">{h}</h3>
                <p className="mt-1 leading-relaxed text-cocoa">{b}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Keys() {
  const tx = useTx();
  const rows: [string, string, string?][] = [
    [tx('Kitchen', 'ครัว'), DEMO_PINS.kitchen],
    [tx('Waiter floor', 'หน้าร้าน'), DEMO_PINS.staff],
    [tx('Owner', 'เจ้าของ'), DEMO_PINS.admin, tx('opens every screen', 'เปิดได้ทุกจอ')],
  ];
  return (
    <div className="mt-8 rounded-2xl border border-line bg-white p-4">
      <p className="flex items-center gap-2 text-sm font-semibold"><KeyRound className="size-4 text-cobalt" aria-hidden /> {tx('Demo PINs', 'PIN สาธิต')}</p>
      <dl className="mt-2 space-y-1.5 text-sm">
        {rows.map(([k, v, note]) => (
          <div key={k} className="flex items-center gap-3">
            <dt className="w-28 text-cocoa">{k}</dt>
            <dd className="flex items-center gap-2"><Kbd>{v}</Kbd>{note && <span className="text-xs text-muted">{note}</span>}</dd>
          </div>
        ))}
        <div className="flex items-center gap-3">
          <dt className="flex w-28 items-center gap-1.5 text-cocoa"><CreditCard className="size-3.5" aria-hidden /> {tx('Test card', 'บัตรทดสอบ')}</dt>
          <dd><Kbd>{TEST_CARD.replace(/(\d{4})(?=\d)/g, '$1 ')}</Kbd></dd>
        </div>
      </dl>
    </div>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line border-b-[3px] bg-porcelain px-1.5 py-0.5 font-mono text-[0.8rem] font-semibold text-ink">{children}</kbd>;
}

function ResetDemo() {
  const tx = useTx();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await endpoints.resetDemo(pin);
      toast(tx('Demo data reset: a fresh week of history and busy tables', 'รีเซ็ตแล้ว: ประวัติ 1 สัปดาห์และโต๊ะที่มีลูกค้าใหม่'));
      await qc.invalidateQueries();
      setOpen(false);
      setPin('');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Error', 'error');
    } finally { setBusy(false); }
  };
  return (
    <div className="mt-3 rounded-2xl border border-dashed border-line p-4">
      <p className="flex items-center gap-2 text-sm font-semibold"><RotateCcw className="size-4 text-cobalt" aria-hidden /> {tx('Reset the demo data', 'รีเซ็ตข้อมูลสาธิต')}</p>
      <p className="mt-0.5 text-xs text-muted">{tx('Reseeds the database for everyone. Needs the owner PIN.', 'สร้างข้อมูลใหม่สำหรับทุกคน ต้องใช้ PIN เจ้าของร้าน')}</p>
      {open ? (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void go(); }}>
          <input className="input max-w-32 font-mono tracking-widest" inputMode="numeric" maxLength={4} autoFocus placeholder={DEMO_PINS.admin}
            aria-label={tx('Owner PIN', 'PIN เจ้าของร้าน')} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
          <button className="btn btn-primary py-2.5" disabled={pin.length !== 4 || busy}>{busy ? <Spinner /> : tx('Reset', 'รีเซ็ต')}</button>
          <button type="button" className="btn btn-ghost py-2.5" onClick={() => setOpen(false)}>{tx('Cancel', 'ยกเลิก')}</button>
        </form>
      ) : (
        <button className="btn btn-ghost mt-3 py-2 text-sm" onClick={() => setOpen(true)}>{tx('Reset…', 'รีเซ็ต…')}</button>
      )}
    </div>
  );
}

function Footer() {
  const tx = useTx();
  return (
    <footer className="bg-navy px-4 py-10 text-white/70">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 sm:flex-row sm:items-center sm:px-5">
        <span className="flex items-center gap-3">
          <Logo size={34} />
          <span className="font-display text-lg text-white">Baan Saffron <span className="text-white/60">· บ้านแซฟฟรอน</span></span>
        </span>
        <p className="max-w-lg text-xs leading-relaxed sm:ml-auto sm:text-right">{tx('Baan Saffron is a fictional restaurant. No real payments, emails or personal data. Demo data resets nightly at 04:00 Bangkok time.', 'บ้านแซฟฟรอนเป็นร้านสมมติ ไม่มีการชำระเงิน อีเมล หรือข้อมูลส่วนตัวจริง ข้อมูลสาธิตรีเซ็ตทุกคืนเวลา 04:00 น.')}</p>
      </div>
    </footer>
  );
}
