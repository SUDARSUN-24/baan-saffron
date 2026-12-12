import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { DEMO_PINS, TEST_CARD } from '../../../shared/config';
import { endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { baht, cx } from '../lib/format';
import { CountUp, FoodArt, LangToggle, Logo, Reveal, Spinner, Steam, useToast } from '../components/ui';
import { ArrowRight, ArrowUp, BarChart3, BellRing, ChefHat, Check, ChevronDown, Clock, Code2, ConciergeBell, CreditCard, Database, ExternalLink, Flame, Info, KeyRound, MapPin, PartyPopper, Radio, RotateCcw, RotateCw, ShoppingBag, Smartphone, TrendingUp, Zap, type LucideIcon } from 'lucide-react';
import { Monitor, Phone, ScaledFrame } from '../components/Frames';
import { savePin } from '../components/PinGate';
import { storage } from '../lib/storage';

function useTx() {
  const { lang } = useLang();
  return (en: string, th: string) => (lang === 'th' ? th : en);
}

export default function Landing() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-plum-deep">
      <Hero />
      <main>
        <DishRibbon />
        <Screens />
        <HowItWorks />
        <Walkthrough />
      </main>
      <Footer />
    </div>
  );
}

// ── Hero ─────────────────────────────────────────────────────────────────────
function Hero() {
  const tx = useTx();
  return (
    <header className="mesh grain relative text-cream">
      <div className="blob top-[-10rem] left-[-8rem] size-[34rem] bg-chili" />
      <div className="blob top-[4rem] right-[-10rem] size-[30rem] bg-saffron" style={{ animationDelay: '-6s' }} />
      <div className="blob bottom-[-14rem] left-[30%] size-[32rem] bg-lotus/80" style={{ animationDelay: '-11s' }} />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,transparent_0%,rgb(26_15_10/.55)_70%)]" />

      <nav className="relative z-10 mx-auto flex max-w-6xl items-center gap-3 px-4 py-5">
        <Logo size={40} className="drop-shadow-[0_4px_14px_rgba(232,163,61,.5)]" />
        <span className="leading-none">
          <span className="block font-display text-xl font-semibold">Baan Saffron</span>
          <span className="block text-[0.66rem] font-semibold tracking-[0.22em] text-cream/60 uppercase">{tx('Restaurant OS · live demo', 'ระบบร้านอาหาร · เดโมสด')}</span>
        </span>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/demo" className="hidden rounded-full border border-cream/20 px-4 py-2 text-sm font-bold text-cream/90 backdrop-blur transition hover:bg-cream/10 sm:block">⧉ {tx('Split view', 'แบ่งจอ')}</Link>
          <LangToggle dark />
        </div>
      </nav>

      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 pt-6 pb-20 lg:grid-cols-[1.05fr_1fr] lg:pt-12 lg:pb-28">
        <div className="stagger">
          <p style={{ ['--i' as string]: 0 }} className="inline-flex items-center gap-2 rounded-full border border-cream/15 bg-cream/5 px-3 py-1.5 text-xs font-bold text-turmeric backdrop-blur">
            <span className="relative flex size-2"><span className="absolute size-full animate-ping rounded-full bg-emerald-400 opacity-70" /><span className="relative size-2 rounded-full bg-emerald-400" /></span>
            {tx('Live on Cloudflare · mock payments only', 'ออนไลน์บน Cloudflare · ชำระเงินจำลองเท่านั้น')}
          </p>
          <h1 style={{ ['--i' as string]: 1 }} className="mt-5 font-display text-[2.7rem] leading-[1.02] font-semibold tracking-tight sm:text-[4.2rem]">
            {tx('Scan. Order.', 'สแกน สั่ง')}<br />
            {tx('Cook. Pay.', 'ปรุง จ่าย')} <span className="shimmer-text inline-block pr-3 whitespace-nowrap italic">{tx('All live.', 'สด ๆ')}</span>
          </h1>
          <p style={{ ['--i' as string]: 2 }} className="mt-5 max-w-xl text-lg leading-relaxed text-cream/75">
            {tx(
              'The whole restaurant on four screens. A guest orders from Table 3, the kitchen hears a chime, the waiter gets the call, and the owner sees the sale land, in the same second.',
              'ร้านอาหารทั้งร้านในสี่หน้าจอ ลูกค้าสั่งจากโต๊ะ 3 ครัวได้ยินเสียงแจ้งเตือน พนักงานได้รับการเรียก และเจ้าของเห็นยอดขายเข้ามา ในวินาทีเดียวกัน',
            )}
          </p>
          <div style={{ ['--i' as string]: 3 }} className="mt-8 flex flex-wrap gap-3">
            <Link to="/demo" className="btn btn-saffron px-6 py-3.5 text-base">▶ {tx('Watch an order flow', 'ดูออเดอร์วิ่งสด')}</Link>
            <Link to="/t/T3" className="btn border border-cream/25 bg-cream/5 px-6 py-3.5 text-base text-cream backdrop-blur hover:bg-cream/15"><Smartphone className="size-5" aria-hidden />{tx('Be Table 3', 'เป็นลูกค้าโต๊ะ 3')}</Link>
          </div>
          <div style={{ ['--i' as string]: 4 }} className="mt-8 flex flex-wrap gap-2 text-xs font-semibold text-cream/60">
            {['React 19', 'Cloudflare Pages', 'Workers · Hono', 'D1 SQLite', 'Durable Objects', 'WebSockets'].map((x) => (
              <span key={x} className="rounded-full border border-cream/10 bg-cream/5 px-2.5 py-1">{x}</span>
            ))}
          </div>
        </div>
        <LiveScene />
      </div>

      {/* Scalloped edge into the next section */}
      <svg className="absolute bottom-[-1px] left-0 z-10 h-8 w-full text-saffron" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden>
        <path fill="currentColor" d="M0 40V20c50 0 50-20 100-20s50 20 100 20 50-20 100-20 50 20 100 20 50-20 100-20 50 20 100 20 50-20 100-20 50 20 100 20 50-20 100-20 50 20 100 20 50-20 100-20 50 20 100 20v20z" />
      </svg>
    </header>
  );
}

const SCENE_DISHES = [
  { emoji: '🦐', color: '#D4553A', name: { en: 'Tom Yum Goong', th: 'ต้มยำกุ้งน้ำข้น' }, opt: { en: 'Thai hot · Large', th: 'เผ็ด · ใหญ่' }, price: 299 },
  { emoji: '🧋', color: '#E89A5A', name: { en: 'Cha Yen', th: 'ชาเย็น' }, opt: { en: 'Large · Boba', th: 'ใหญ่ · ไข่มุก' }, price: 104 },
  { emoji: '🍜', color: '#F0B35A', name: { en: 'Pad Thai Goong', th: 'ผัดไทยกุ้งสด' }, opt: { en: 'Medium · + Kai dao', th: 'เผ็ดน้อย · + ไข่ดาว' }, price: 204 },
  { emoji: '🥗', color: '#A9C27A', name: { en: 'Som Tam Thai', th: 'ส้มตำไทย' }, opt: { en: 'Very hot 🔥', th: 'เผ็ดมาก 🔥' }, price: 89 },
];

/** A looping, self-playing story: the phone sends a dish, the kitchen ticket lands and cooks. */
function LiveScene() {
  const tx = useTx();
  const { L } = useLang();
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), 1500); return () => clearInterval(id); }, []);
  const dish = SCENE_DISHES[Math.floor(t / 4) % SCENE_DISHES.length];
  const phase = t % 4; // 0 sending · 1 new · 2 cooking · 3 ready
  const status = [
    { label: tx('Sending…', 'กำลังส่ง…'), cls: 'bg-cream/15 text-cream' },
    { label: tx('New', 'ใหม่'), cls: 'bg-sky-400 text-sky-950' },
    { label: tx('Cooking', 'กำลังทำ'), cls: 'bg-orange-400 text-orange-950' },
    { label: tx('Ready', 'พร้อมเสิร์ฟ'), cls: 'bg-emerald-400 text-emerald-950' },
  ][phase];
  const steps = [tx('Received', 'รับแล้ว'), tx('Preparing', 'กำลังทำ'), tx('Ready', 'พร้อม')];

  return (
    <div className="relative mx-auto h-[30rem] w-full max-w-[34rem] sm:h-[33rem]" aria-label={tx('Animated preview of an order flowing to the kitchen', 'ตัวอย่างออเดอร์วิ่งเข้าครัว')} role="img">
      {/* floating spices */}
      {[['🌶️', 'top-2 left-[42%]', '0s'], ['🌿', 'top-[40%] -left-2', '-2s'], ['🍋', 'bottom-6 left-[46%]', '-4s'], ['⭐', 'top-10 right-2', '-1s'], ['🧄', 'bottom-24 right-[-0.5rem]', '-3s']].map(([e, pos, d]) => (
        <span key={e} className={cx('absolute z-20 text-3xl drop-shadow-lg animate-float', pos)} style={{ animationDelay: d }} aria-hidden>{e}</span>
      ))}

      {/* Phone */}
      <div className="absolute top-4 left-0 z-10 w-[13.5rem] -rotate-6 animate-float sm:w-60" style={{ animationDuration: '8s' }}>
        <div className="relative rounded-[2.2rem] border-[7px] border-[#120a14] bg-cream p-3 pt-6 text-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,.7)]">
          <div className="absolute top-1.5 left-1/2 h-3.5 w-16 -translate-x-1/2 rounded-full bg-[#120a14]" />
          <div className="flex items-center gap-2"><Logo size={22} /><span className="font-display text-sm font-semibold">Baan Saffron</span><span className="ml-auto rounded-full bg-ink px-2 py-0.5 text-[0.6rem] font-bold text-cream">T3</span></div>
          <div key={dish.emoji} className="mt-3 overflow-hidden rounded-2xl bg-paper shadow-soft animate-pop">
            <div className="relative">
              <FoodArt item={dish} size="lg" className="h-28 w-full" />
              <Steam />
            </div>
            <div className="p-2.5">
              <p className="text-sm leading-tight font-bold">{L(dish.name)}</p>
              <p className="text-[0.65rem] text-muted">{L(dish.opt)}</p>
            </div>
          </div>
          <div className={cx('mt-2.5 rounded-full py-2 text-center text-xs font-bold text-white transition-all duration-300', phase === 0 ? 'scale-95 bg-chili-deep' : 'bg-chili')}>
            {phase === 0 ? tx('Sending to kitchen…', 'กำลังส่งเข้าครัว…') : `✓ ${tx('Sent', 'ส่งแล้ว')} · ${baht(dish.price)}`}
          </div>
          <div className="mt-3 flex items-center gap-1">
            {steps.map((s, i) => (
              <div key={s} className="flex-1">
                <div className="h-1.5 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-gradient-to-r from-saffron to-chili transition-all duration-700" style={{ width: phase > i ? '100%' : '0%' }} /></div>
                <p className={cx('mt-1 text-center text-[0.55rem] font-bold', phase > i ? 'text-chili' : 'text-muted')}>{s}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Travelling order dot */}
      <svg className="absolute top-[8rem] left-[11rem] z-0 h-32 w-48 sm:left-[13rem]" viewBox="0 0 200 120" fill="none" aria-hidden>
        <path d="M5 90 C 60 0, 140 0, 195 40" stroke="rgb(246 196 83 / .5)" strokeWidth="2" strokeDasharray="6 8" style={{ animation: 'dash 1.2s linear infinite' }} />
        {phase === 0 && (
          <circle key={t} r="6" fill="#F6C453">
            <animateMotion dur="1.4s" repeatCount="1" fill="freeze" path="M5 90 C 60 0, 140 0, 195 40" />
          </circle>
        )}
      </svg>

      {/* Kitchen ticket */}
      <div className="absolute right-0 bottom-6 z-10 w-[15rem] rotate-3 sm:w-64">
        <div className="rounded-2xl border border-white/10 bg-[#1d1612]/95 p-3.5 text-kds-text shadow-[0_30px_60px_-20px_rgba(0,0,0,.8)] backdrop-blur">
          <div className="flex items-center gap-2 text-[0.65rem] font-bold tracking-[0.2em] text-kds-dim uppercase"><Flame className="size-3.5 text-orange-400" aria-hidden />{tx('Kitchen', 'ครัว')}<span className="ml-auto flex items-center gap-1 tracking-normal normal-case"><span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />Live</span></div>
          {phase === 0 ? (
            <div className="mt-3 grid h-[7.4rem] place-items-center rounded-xl border border-dashed border-white/15 text-xs text-kds-dim">{tx('Waiting for orders…', 'รอออเดอร์…')}</div>
          ) : (
            <div key={dish.emoji} className={cx('ticket-in mt-3 rounded-xl border-2 bg-kds-card p-3 transition-colors duration-500', phase === 3 ? 'border-emerald-400' : phase === 2 ? 'border-orange-400' : 'border-sky-400')}>
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-lg bg-kds-text font-display text-lg font-bold text-kds-bg">T3</span>
                <span className="text-xs font-bold text-kds-dim">#12{40 + (Math.floor(t / 4) % 50)}</span>
                <span className={cx('ml-auto rounded-full px-2 py-0.5 text-[0.65rem] font-black uppercase transition-colors duration-300', status.cls)}>{status.label}</span>
              </div>
              <p className="mt-2 text-sm font-bold">1 × {L(dish.name)}</p>
              <p className="text-xs font-semibold text-orange-300">{L(dish.opt)}</p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gradient-to-r from-sky-400 via-orange-400 to-emerald-400 transition-all duration-700" style={{ width: `${(phase / 3) * 100}%` }} /></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Dish ribbon ─────────────────────────────────────────────────────────────
function DishRibbon() {
  const { L, lang } = useLang();
  const menu = useQuery({ queryKey: ['menu'], queryFn: endpoints.menu, staleTime: 60_000 });
  const items = (menu.data?.items ?? []).filter((i) => i.kind === 'item' && !i.hidden);
  const row = items.length ? items : SCENE_DISHES.map((d, i) => ({ id: String(i), emoji: d.emoji, color: d.color, name: d.name, price: d.price }));
  return (
    <section className="relative z-10 -mt-px overflow-hidden bg-saffron py-4" aria-label="Menu highlights">
      <div className="marquee gap-3">
        {[...row, ...row].map((i, n) => (
          <span key={n} className="flex shrink-0 items-center gap-2.5 rounded-full bg-cream/90 py-1.5 pr-4 pl-1.5 text-sm font-bold text-ink shadow-soft">
            <FoodArt item={i} size="sm" className="size-9 rounded-full" />
            {L(i.name)}
            <span className="font-semibold text-muted">{lang === 'en' ? i.name.th : i.name.en}</span>
            <span className="text-chili tabular">{baht(i.price)}</span>
          </span>
        ))}
      </div>
    </section>
  );
}

// ── Screens bento ───────────────────────────────────────────────────────────
type ScreenId = 'guest' | 'kitchen' | 'staff' | 'admin';
type ScreenInfo = { id: ScreenId; to: string; pin: string | null; icon: LucideIcon; gradient: string; dark?: boolean; title: string; short: string; tries: string[] };

/** True once the element has come near the screen, so heavy previews load only when someone scrolls to them. */
function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

function Screens() {
  const tx = useTx();
  const [ref, seen] = useSeen<HTMLDivElement>();
  const [active, setActive] = useState<ScreenId>('guest');
  const screens: ScreenInfo[] = [
    { id: 'guest', to: '/t/T3', pin: null, icon: Smartphone, gradient: 'from-chili via-[#c0503a] to-lotus',
      title: tx('Guest at Table 3', 'ลูกค้าโต๊ะ 3'), short: tx('Menu, shared cart, live tracking, games, split bill', 'เมนู ตะกร้าร่วม ติดตามสด เกม แยกบิล'),
      tries: [tx('Tap a dish, pick a spice level and add it', 'แตะเมนู เลือกระดับเผ็ด แล้วเพิ่ม'), tx('Open “While you wait” and spin the wheel', 'เปิด “ระหว่างรอ” แล้วหมุนวงล้อ'), tx('Switch the menu to ไทย at the top', 'สลับเมนูเป็น EN ที่ด้านบน')] },
    { id: 'kitchen', to: '/kitchen', pin: DEMO_PINS.kitchen, icon: Flame, gradient: 'from-[#110c09] via-[#231a14] to-[#3a2c22]',
      title: tx('Kitchen display', 'จอครัว'), short: tx('One card per table, timers, one-tap ready', 'หนึ่งการ์ดต่อโต๊ะ ตัวจับเวลา แตะครั้งเดียวพร้อม'),
      tries: [tx('Tap Start on a new table', 'กด เริ่มทำ ที่โต๊ะใหม่'), tx('Tap a dish to mark it ready, tap again to undo', 'แตะจานเพื่อทำเครื่องหมายว่าพร้อม แตะอีกครั้งเพื่อยกเลิก'), tx('Timers turn yellow at 10 min and red at 15', 'ตัวจับเวลาเป็นสีเหลืองที่ 10 นาที แดงที่ 15')] },
    { id: 'staff', to: '/staff', pin: DEMO_PINS.staff, icon: ConciergeBell, gradient: 'from-leaf via-[#4d6a2f] to-teal',
      title: tx('Waiter floor', 'หน้าร้าน'), short: tx('Live floor plan, waiter calls, dishes to serve', 'ผังโต๊ะสด การเรียกพนักงาน อาหารพร้อมเสิร์ฟ'),
      tries: [tx('Answer a call: On my way, then Done', 'ตอบการเรียก: กำลังไป แล้ว เสร็จ'), tx('Mark a ready dish as served', 'กด เสิร์ฟแล้ว ที่อาหารที่พร้อม'), tx('Tap a table to see its details', 'แตะโต๊ะเพื่อดูรายละเอียด')] },
    { id: 'admin', to: '/admin', pin: DEMO_PINS.admin, icon: BarChart3, gradient: 'from-saffron via-mango to-turmeric', dark: true,
      title: tx('Owner dashboard', 'แดชบอร์ดเจ้าของร้าน'), short: tx('Sales, menu, sold out, table QR codes', 'ยอดขาย เมนู ของหมด QR โต๊ะ'),
      tries: [tx('Switch between Today and 7 days', 'สลับ วันนี้ กับ 7 วัน'), tx('Mark a dish sold out under Menu', 'ตั้งเมนูหมดในแท็บ เมนู'), tx('Print the table QR codes', 'พิมพ์ QR โต๊ะ')] },
  ];
  const cur = screens.find((s) => s.id === active)!;
  useEffect(() => {
    // Public demo PINs: unlock the staff previews so they open straight away (same as the split view)
    if (!seen) return;
    savePin('kitchen', DEMO_PINS.kitchen); savePin('staff', DEMO_PINS.staff); savePin('admin', DEMO_PINS.admin);
  }, [seen]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = screens[(i + d + screens.length) % screens.length];
    setActive(next.id);
    document.getElementById(`screen-tab-${next.id}`)?.focus();
  };

  return (
    <section className="paper relative px-4 py-20 sm:py-24" aria-labelledby="screens">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="text-xs font-bold tracking-[0.25em] text-chili uppercase">{tx('Four screens · one kitchen', 'สี่หน้าจอ · ครัวเดียว')}</p>
          <h2 id="screens" className="mt-2 max-w-2xl font-display text-4xl leading-tight font-semibold sm:text-5xl">{tx('Open any screen. They all talk to each other.', 'เปิดหน้าจอไหนก็ได้ ทุกจอเชื่อมกันหมด')}</h2>
          <p className="mt-3 max-w-2xl text-cocoa">{tx('Pick a screen to try it right here. These are the real, live pages, so what you do in one shows up in the others.', 'เลือกหน้าจอเพื่อลองได้ที่นี่ เป็นหน้าจริงที่ทำงานสด สิ่งที่ทำในจอหนึ่งจะขึ้นในจออื่นด้วย')}</p>
        </Reveal>

        <div ref={ref} className="mt-10 grid gap-5 lg:grid-cols-[21rem_1fr]">
          <div role="tablist" aria-label={tx('Screens', 'หน้าจอ')} aria-orientation="vertical" className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {screens.map((s, i) => {
              const on = s.id === active;
              return (
                <button key={s.id} id={`screen-tab-${s.id}`} role="tab" aria-selected={on} aria-controls="screen-panel" tabIndex={on ? 0 : -1}
                  onClick={() => setActive(s.id)} onKeyDown={(e) => onKey(e, i)}
                  className={cx('group flex w-64 shrink-0 items-center gap-4 rounded-2xl border-2 p-3.5 text-left transition lg:w-auto',
                    on ? 'border-chili/50 bg-paper shadow-lift' : 'border-transparent bg-paper/50 hover:border-line hover:bg-paper')}>
                  <span className={cx('grid size-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br shadow-soft transition-transform duration-300 group-hover:-rotate-6', s.gradient, s.dark ? 'text-ink' : 'text-white', on && 'scale-105')}>
                    <s.icon className="size-7" strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-xl leading-tight font-semibold">{s.title}</span>
                    <span className="mt-0.5 block text-sm leading-snug text-muted">{s.short}</span>
                    <span className={cx('mt-1.5 inline-block rounded-full px-2 py-0.5 font-mono text-xs font-bold', on ? 'bg-chili/10 text-chili' : 'bg-sand text-cocoa')}>{s.pin ? `PIN ${s.pin}` : tx('No PIN', 'ไม่ต้องใช้ PIN')}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div id="screen-panel" role="tabpanel" aria-labelledby={`screen-tab-${active}`} className="grain relative overflow-hidden rounded-[1.8rem] bg-plum-deep p-4 text-cream shadow-lift sm:p-5">
            <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
              <span className="inline-flex items-center gap-2 font-bold whitespace-nowrap"><span className="size-2 animate-pulse rounded-full bg-emerald-400" aria-hidden />{tx('Live preview', 'ตัวอย่างสด')}</span>
              <span className="text-cream/60">{tx('This is the real screen, click around.', 'นี่คือหน้าจอจริง ลองคลิกได้เลย')}</span>
            </div>
            <div className={cx(cur.id === 'guest' && 'sm:grid sm:grid-cols-[1fr_17rem] sm:items-center sm:gap-6')}>
            <div className="flex h-[30rem] flex-col sm:h-[32rem]">
              {!seen ? <div className="grid flex-1 place-items-center"><Spinner className="size-8" /></div>
                : cur.id === 'guest'
                  ? <Phone key="guest" src={cur.to} title={cur.title} />
                  : <Monitor><ScaledFrame key={cur.id} src={cur.to} title={cur.title} hidden={false} /></Monitor>}
            </div>
            <div className={cx('mt-4 grid gap-4', cur.id === 'guest' ? 'sm:mt-0' : 'sm:grid-cols-[1fr_auto] sm:items-end')}>
              <div>
                <p className="text-xs font-bold tracking-[0.2em] text-turmeric uppercase">{tx('Things to try', 'ลองทำดู')}</p>
                <ol className="mt-2 grid gap-1.5 text-sm">
                  {cur.tries.map((x, i) => (
                    <li key={x} className="flex items-start gap-2.5">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold text-turmeric tabular">{i + 1}</span>
                      <span className="pt-0.5 text-cream/85">{x}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <Link to={cur.to} className="btn btn-saffron justify-self-start px-5 py-3">{tx('Open full screen', 'เปิดเต็มจอ')} <ArrowRight className="size-4" aria-hidden /></Link>
            </div>
            </div>
          </div>
        </div>

        <Reveal delay={100}>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-dashed border-line bg-paper/70 px-5 py-3.5 text-sm text-cocoa backdrop-blur">
            <span className="inline-flex items-center gap-1.5 font-bold text-ink"><KeyRound className="size-4" aria-hidden />{tx('Demo PINs', 'PIN สาธิต')}</span>
            <span>{tx('Kitchen', 'ครัว')} <Kbd>{DEMO_PINS.kitchen}</Kbd></span>
            <span>{tx('Staff', 'พนักงาน')} <Kbd>{DEMO_PINS.staff}</Kbd></span>
            <span>{tx('Owner', 'เจ้าของ')} <Kbd>{DEMO_PINS.admin}</Kbd> <span className="text-muted">{tx('(opens all)', '(เปิดได้ทุกจอ)')}</span></span>
            <span className="inline-flex items-center gap-1.5"><CreditCard className="size-4" aria-hidden /><Kbd>{TEST_CARD.replace(/(\d{4})(?=\d)/g, '$1 ')}</Kbd></span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line border-b-[3px] bg-white px-1.5 py-0.5 font-mono text-[0.8rem] font-bold text-ink">{children}</kbd>;
}

// ── How it works ────────────────────────────────────────────────────────────
function HowItWorks() {
  const tx = useTx();
  const label = tx('Guests and staff send requests to a Cloudflare Worker, which writes D1 and pushes events through a Durable Object to every screen.', 'ลูกค้าและพนักงานส่งคำขอไปยัง Worker ซึ่งบันทึก D1 และส่งเหตุการณ์ผ่าน Durable Object ไปยังทุกจอ');
  const labels = {
    guest: [tx('Guest phones', 'มือถือลูกค้า'), 'React · /t/T3'],
    staff: [tx('Staff screens', 'จอพนักงาน'), 'kitchen · staff · owner'],
    worker: ['Worker API', tx('prices · rules · PINs', 'ราคา · กฎ · PIN')],
    hub: ['Durable Object', tx('WebSocket push', 'ส่งผ่าน WebSocket')],
    db: ['D1 SQLite', tx('orders · bills · menu', 'ออเดอร์ · บิล · เมนู')],
  } as const;
  return (
    <section className="mesh grain relative px-4 py-20 text-cream sm:py-24" aria-labelledby="how">
      <div className="absolute inset-0 -z-20 bg-plum" />
      <div className="blob top-10 right-[-6rem] size-80 bg-lotus/50" />
      <div className="blob bottom-[-6rem] left-[-4rem] size-96 bg-saffron/40" style={{ animationDelay: '-7s' }} />
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="text-xs font-bold tracking-[0.25em] text-turmeric uppercase">{tx('Under the hood', 'เบื้องหลัง')}</p>
          <h2 id="how" className="mt-2 max-w-2xl font-display text-4xl leading-tight font-semibold sm:text-5xl">{tx('One Worker decides. One hub tells everyone.', 'Worker ตัดสินใจ Hub กระจายให้ทุกจอ')}</h2>
        </Reveal>
        <Reveal delay={120}>
          <div className="mt-10 rounded-[1.6rem] border border-cream/10 bg-plum-deep/50 p-4 backdrop-blur">
            <Diagram vertical={false} className="hidden md:block" label={label} labels={labels} />
            <Diagram vertical className="mx-auto max-w-sm md:hidden" label={label} labels={labels} />
          </div>
        </Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { n: 1, pre: '<', suffix: ' s', label: tx('Order to kitchen screen', 'จากสั่งถึงจอครัว') },
            { n: 28, label: tx('Dishes & combos, in EN + ไทย', 'เมนูและคอมโบ สองภาษา') },
            { n: 3, suffix: ' s', label: tx('Polling fallback if sockets drop', 'โพลสำรองถ้าซ็อกเก็ตหลุด') },
            { n: 0, pre: '฿', label: tx('Running cost on the free tier', 'ค่าใช้จ่ายบนแพ็กเกจฟรี') },
          ].map((s, i) => (
            <Reveal key={i} delay={i * 90}>
              <div className="lift rounded-2xl border border-cream/10 bg-cream/5 p-5 backdrop-blur">
                <p className="font-display text-5xl font-semibold text-turmeric tabular">{s.pre}<CountUp value={s.n} />{s.suffix}</p>
                <p className="mt-1 text-sm text-cream/70">{s.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

type Labels = Record<'guest' | 'staff' | 'worker' | 'hub' | 'db', readonly [string, string]>;

/** Animated architecture map: dashed links with packets moving along them. Wide on desktop, stacked on phones. */
function Diagram({ vertical, className, label, labels }: { vertical: boolean; className: string; label: string; labels: Labels }) {
  const W = vertical ? 360 : 900;
  const H = vertical ? 480 : 300;
  const pos = vertical
    ? { guest: [95, 60], staff: [265, 60], worker: [180, 240], hub: [95, 420], db: [265, 420] }
    : { guest: [120, 90], staff: [120, 250], worker: [470, 170], hub: [720, 90], db: [720, 250] };
  const icon = { guest: Smartphone, staff: ChefHat, worker: Zap, hub: Radio, db: Database } as const;
  const accent = { guest: '#D9774A', staff: '#7CC7F0', worker: '#F6C453', hub: '#D9774A', db: '#7CC7F0' } as const;
  const paths = vertical
    ? [
      { d: 'M95 94 C 95 160, 180 150, 180 206', c: '#F6C453' },
      { d: 'M265 94 C 265 160, 180 150, 180 206', c: '#F6C453' },
      { d: 'M180 274 C 180 340, 95 330, 95 386', c: '#D9774A' },
      { d: 'M180 274 C 180 340, 265 330, 265 386', c: '#7CC7F0' },
      { d: 'M14 400 C 2 320, 2 160, 14 80', c: '#D9774A' },
    ]
    : [
      { d: 'M200 90 C 290 90, 300 170, 390 170', c: '#F6C453' },
      { d: 'M200 250 C 290 250, 300 170, 390 170', c: '#F6C453' },
      { d: 'M550 170 C 600 170, 600 90, 640 90', c: '#D9774A' },
      { d: 'M550 170 C 600 170, 600 250, 640 250', c: '#7CC7F0' },
      { d: 'M800 90 C 870 90, 870 20, 450 20 C 120 20, 120 40, 120 56', c: '#D9774A' },
    ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cx('w-full', className)} role="img" aria-label={label}>
      {paths.map((p, i) => (
        <g key={i}>
          <path d={p.d} fill="none" stroke={p.c} strokeOpacity=".4" strokeWidth="2" strokeDasharray="6 8" style={{ animation: 'dash 1.4s linear infinite' }} />
          <circle r="5" fill={p.c}><animateMotion dur={`${2.2 + i * 0.4}s`} repeatCount="indefinite" path={p.d} /></circle>
        </g>
      ))}
      {(Object.keys(pos) as (keyof typeof pos)[]).map((k) => {
        const [x, y] = pos[k];
        const I = icon[k];
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <rect x="-80" y="-34" width="160" height="68" rx="18" fill="#301d15" stroke={accent[k]} strokeOpacity=".7" />
            <I x={-66} y={-12} width={24} height={24} color={accent[k]} strokeWidth={1.75} aria-hidden />
            <text x="-26" y="-6" fill="#FBF4E8" fontSize="14" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">{labels[k][0]}</text>
            <text x="-26" y="13" fill="#FBF4E8" fillOpacity=".6" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">{labels[k][1]}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ── Walkthrough ─────────────────────────────────────────────────────────────
function Walkthrough() {
  const tx = useTx();
  const steps: { icon: LucideIcon; title: string; body: string; to: string; where: string }[] = [
    { icon: ShoppingBag, title: tx('Order', 'สั่ง'), to: '/t/T3', where: tx('Guest phone', 'มือถือลูกค้า'), body: tx('As Table 3, add Tom Yum Goong (pick a spice level) and a Cha Yen, then send it to the kitchen.', 'ในโต๊ะ 3 เพิ่มต้มยำกุ้ง (เลือกระดับเผ็ด) และชาเย็น แล้วกดส่งเข้าครัว') },
    { icon: BellRing, title: tx('Kitchen', 'ครัว'), to: '/kitchen', where: tx('Kitchen', 'ครัว'), body: tx('The order appears on the kitchen display within a second, on Table 3’s card. Tap Start, then Ready.', 'ออเดอร์ขึ้นจอครัวภายในหนึ่งวินาทีบนการ์ดโต๊ะ 3 กด เริ่มทำ แล้ว พร้อม') },
    { icon: MapPin, title: tx('Track', 'ติดตาม'), to: '/t/T3', where: tx('Guest phone', 'มือถือลูกค้า'), body: tx('The guest’s tracker moves Received → Preparing → Ready by itself.', 'หน้าลูกค้าเปลี่ยนสถานะ รับแล้ว → กำลังทำ → พร้อม เอง') },
    { icon: ConciergeBell, title: tx('Serve', 'เสิร์ฟ'), to: '/staff', where: tx('Waiter floor', 'หน้าร้าน'), body: tx('On the waiter floor, mark it Served. Try “Call a waiter” from the phone too.', 'ที่หน้าพนักงาน กด เสิร์ฟแล้ว และลองกด “เรียกพนักงาน” จากมือถือ') },
    { icon: RotateCw, title: tx('Play & win', 'เล่นและรับรางวัล'), to: '/t/T3', where: tx('Guest phone', 'มือถือลูกค้า'), body: tx('Spin the wheel in “While you wait” to win a coupon that comes off the bill.', 'หมุนวงล้อใน “ระหว่างรอ” รับคูปองใช้กับบิล') },
    { icon: CreditCard, title: tx('Pay', 'จ่าย'), to: '/t/T3', where: tx('Guest phone', 'มือถือลูกค้า'), body: tx('Split the bill by items, add a tip, then pay one share by mock PromptPay and one by card 4242…', 'แยกบิลตามรายการ ใส่ทิป จ่ายส่วนหนึ่งด้วยพร้อมเพย์จำลอง อีกส่วนด้วยบัตร 4242…') },
    { icon: TrendingUp, title: tx('Close the loop', 'ปิดงาน'), to: '/admin', where: tx('Owner dashboard', 'แดชบอร์ด'), body: tx('Print the receipt, leave a review, and watch the sale land on the owner dashboard.', 'พิมพ์ใบเสร็จ ให้รีวิว แล้วดูยอดขายขึ้นแดชบอร์ดเจ้าของร้าน') },
  ];
  // Progress is kept on this device, so the tour picks up where you left off
  const [done, setDone] = useState<number[]>(() => storage.getJSON<number[]>('bs-tour-done', []));
  const firstOpen = () => { const i = steps.findIndex((_, k) => !done.includes(k)); return i < 0 ? -1 : i; };
  const [open, setOpen] = useState<number>(firstOpen);
  const save = (d: number[]) => { setDone(d); storage.set('bs-tour-done', JSON.stringify(d)); };
  const finish = (i: number) => {
    const d = done.includes(i) ? done : [...done, i];
    save(d);
    const next = steps.findIndex((_, k) => k > i && !d.includes(k));
    setOpen(next);
  };
  const undo = (i: number) => save(done.filter((k) => k !== i));
  const pct = Math.round((done.length / steps.length) * 100);
  const unlock = () => { savePin('kitchen', DEMO_PINS.kitchen); savePin('staff', DEMO_PINS.staff); savePin('admin', DEMO_PINS.admin); };

  return (
    <section className="paper px-4 py-20 sm:py-24" aria-labelledby="walk">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.3fr]">
        <Reveal>
          <div className="lg:sticky lg:top-10">
            <p className="text-xs font-bold tracking-[0.25em] text-chili uppercase">{tx('Two-minute tour', 'ทัวร์สองนาที')}</p>
            <h2 id="walk" className="mt-2 font-display text-4xl leading-tight font-semibold sm:text-5xl">{tx('Follow one order from start to finish.', 'ตามออเดอร์หนึ่งจานตั้งแต่ต้นจนจบ')}</h2>
            <p className="mt-3 text-cocoa">{tx('Each step opens the right screen in a new tab. Tick it off when you are done and the next one opens.', 'แต่ละขั้นจะเปิดหน้าจอที่ถูกต้องในแท็บใหม่ ทำเสร็จแล้วกดเสร็จ ขั้นต่อไปจะเปิดเอง')}</p>
            <Link to="/demo" className="btn btn-primary mt-6 px-6 py-3.5">⧉ {tx('Open guest + kitchen side by side', 'เปิดลูกค้า + ครัว ข้างกัน')}</Link>
            <ResetDemo />
          </div>
        </Reveal>

        <div>
          <div className="card mb-5 p-4">
            <div className="flex items-center gap-3">
              <p className="text-sm font-bold"><span className="tabular">{done.length}</span> {tx(`of ${steps.length} steps done`, `จาก ${steps.length} ขั้นเสร็จแล้ว`)}</p>
              {done.length > 0 && <button className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-full border-2 border-line px-3 text-sm font-bold text-cocoa hover:bg-sand" onClick={() => { save([]); setOpen(0); }}><RotateCcw className="size-3.5" aria-hidden />{tx('Start over', 'เริ่มใหม่')}</button>}
            </div>
            <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={tx('Tour progress', 'ความคืบหน้า')}>
              <div className="h-full rounded-full bg-gradient-to-r from-saffron to-chili transition-[width] duration-700" style={{ width: `${pct}%` }} />
            </div>
            {done.length === steps.length && <p className="mt-3 flex items-center gap-2 text-sm font-bold text-leaf animate-pop"><PartyPopper className="size-4" aria-hidden />{tx('You followed an order all the way from the phone to the owner’s dashboard.', 'คุณตามออเดอร์ได้ครบตั้งแต่มือถือจนถึงแดชบอร์ดเจ้าของร้าน')}</p>}
          </div>

          <ol className="relative space-y-3 before:absolute before:top-4 before:bottom-4 before:left-[1.35rem] before:w-0.5 before:bg-gradient-to-b before:from-saffron before:via-chili before:to-lotus">
            {steps.map((s, i) => {
              const isOpen = open === i;
              const isDone = done.includes(i);
              return (
                <Reveal as="li" key={i} delay={i * 50} className="relative flex gap-4">
                  <span className={cx('relative z-10 grid size-11 shrink-0 place-items-center rounded-full shadow-lift ring-4 ring-cream transition duration-300',
                    isDone ? 'bg-leaf text-white' : isOpen ? 'scale-110 bg-chili text-white' : 'bg-gradient-to-br from-plum to-[#5c3826] text-turmeric')}>
                    {isDone ? <Check className="size-5" strokeWidth={3} aria-hidden /> : <s.icon className="size-5" aria-hidden />}
                  </span>
                  <div className={cx('card flex-1 overflow-hidden transition', isOpen && 'ring-2 ring-chili/30')}>
                    <button className="flex w-full items-center gap-3 p-4 text-left" aria-expanded={isOpen} aria-controls={`step-${i}`} onClick={() => setOpen(isOpen ? -1 : i)}>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold tracking-widest text-muted uppercase tabular">{tx('Step', 'ขั้นที่')} {i + 1} · {s.where}</span>
                        <span className={cx('block font-display text-xl font-semibold', isDone && 'text-muted line-through decoration-2')}>{s.title}</span>
                      </span>
                      {isDone && <span className="rounded-full bg-leaf-soft px-2.5 py-1 text-xs font-bold text-leaf">{tx('Done', 'เสร็จ')}</span>}
                      <ChevronDown className={cx('size-5 shrink-0 text-muted transition-transform duration-300', isOpen && 'rotate-180')} aria-hidden />
                    </button>
                    <div id={`step-${i}`} className={cx('grid transition-[grid-template-rows] duration-300 ease-out', isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                      <div className="overflow-hidden">
                        <div className="px-4 pb-4">
                          <p className="text-cocoa">{s.body}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <a href={s.to} target="_blank" rel="noopener" onClick={unlock} tabIndex={isOpen ? 0 : -1} className="btn btn-primary px-4 py-2.5 text-sm">{tx('Try it', 'ลองเลย')} <ExternalLink className="size-4" aria-hidden /></a>
                            {isDone
                              ? <button tabIndex={isOpen ? 0 : -1} className="btn btn-ghost py-2.5 text-sm" onClick={() => undo(i)}>{tx('Not done yet', 'ยังไม่เสร็จ')}</button>
                              : <button tabIndex={isOpen ? 0 : -1} className="btn btn-ghost py-2.5 text-sm" onClick={() => finish(i)}><Check className="size-4" strokeWidth={3} aria-hidden />{tx('Done, next step', 'เสร็จ ไปขั้นต่อไป')}</button>}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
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
    <div className="mt-8 rounded-2xl border border-dashed border-line bg-paper/60 p-4 backdrop-blur">
      <p className="text-sm font-bold">↺ {tx('Reset demo data', 'รีเซ็ตข้อมูลสาธิต')}</p>
      <p className="text-xs text-muted">{tx('Reseeds the database for everyone. Needs the owner PIN.', 'สร้างข้อมูลใหม่สำหรับทุกคน ต้องใช้ PIN เจ้าของร้าน')}</p>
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
  const links: [string, string, string | null][] = [
    ['/t/T3', tx('Guest phone · Table 3', 'มือถือลูกค้า · โต๊ะ 3'), null],
    ['/kitchen', tx('Kitchen display', 'จอครัว'), DEMO_PINS.kitchen],
    ['/staff', tx('Waiter floor', 'หน้าร้าน'), DEMO_PINS.staff],
    ['/admin', tx('Owner dashboard', 'แดชบอร์ดเจ้าของร้าน'), DEMO_PINS.admin],
    ['/demo', tx('Split view', 'มุมมองแบ่งจอ'), null],
  ];
  const stack = ['React 19', 'Vite', 'Tailwind CSS', 'Cloudflare Pages', 'Workers · Hono', 'D1 SQLite', 'Durable Objects'];
  return (
    <footer className="bg-plum-deep text-cream/70">
      {/* Call to action */}
      <div className="mesh grain relative overflow-hidden border-b border-cream/10 px-4 py-14">
        <div className="blob -top-24 left-[10%] size-72 bg-chili/50" />
        <div className="blob -right-10 -bottom-24 size-72 bg-saffron/40" style={{ animationDelay: '-6s' }} />
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 md:flex-row md:items-center">
          <div className="flex-1">
            <p className="font-display text-3xl leading-tight font-semibold text-cream sm:text-4xl">{tx('Hungry? Table 3 is free.', 'หิวไหม? โต๊ะ 3 ว่างอยู่')}</p>
            <p className="mt-2 text-cream/70">{tx('Order from the phone and watch the kitchen light up.', 'สั่งจากมือถือแล้วดูจอครัวสว่างขึ้น')}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/t/T3" className="btn btn-saffron px-6 py-3.5"><Smartphone className="size-5" aria-hidden />{tx('Be Table 3', 'เป็นโต๊ะ 3')}</Link>
            <Link to="/demo" className="btn border-2 border-cream/25 px-6 py-3.5 text-cream hover:bg-cream/10">⧉ {tx('Split view', 'แบ่งจอ')}</Link>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Logo size={40} />
            <p className="font-display text-xl leading-tight text-cream">Baan Saffron<span className="block text-sm text-cream/50">บ้านแซฟฟรอน</span></p>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">{tx('A Thai kitchen in Bangkok, run on four screens that update each other live.', 'ครัวไทยในกรุงเทพฯ ที่ทำงานบนสี่หน้าจอซึ่งอัปเดตกันแบบสด')}</p>
          <div className="mt-5 w-fit"><LangToggle dark /></div>
        </div>

        <nav aria-label={tx('Screens', 'หน้าจอ')}>
          <p className="text-xs font-bold tracking-[0.2em] text-turmeric uppercase">{tx('Open a screen', 'เปิดหน้าจอ')}</p>
          <ul className="mt-4 space-y-1">
            {links.map(([to, label, pin]) => (
              <li key={to}>
                <Link to={to} className="group -mx-2 flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm text-cream/80 transition hover:bg-cream/5 hover:text-cream">
                  <span className="flex-1">{label}</span>
                  {pin && <span className="rounded bg-cream/10 px-1.5 py-0.5 font-mono text-xs text-cream/70">{pin}</span>}
                  <ArrowRight className="size-4 -translate-x-1 text-saffron opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-turmeric uppercase">{tx('How it is built', 'สร้างด้วย')}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {stack.map((x) => <li key={x} className="rounded-full border border-cream/15 px-3 py-1 text-xs font-semibold text-cream/80 transition hover:border-saffron hover:text-cream">{x}</li>)}
          </ul>
          <a href="https://github.com/SUDARSUN-24/baan-saffron" target="_blank" rel="noopener" className="mt-5 inline-flex min-h-10 items-center gap-2 text-sm font-bold text-cream/80 hover:text-saffron">
            <Code2 className="size-4" aria-hidden />{tx('Source code', 'ซอร์สโค้ด')} <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>

        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-turmeric uppercase">{tx('About this demo', 'เกี่ยวกับเดโมนี้')}</p>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex gap-2.5"><Info className="mt-0.5 size-4 shrink-0 text-saffron" aria-hidden />{tx('Baan Saffron is fictional. No real payments, emails or personal data.', 'บ้านแซฟฟรอนเป็นร้านสมมติ ไม่มีการชำระเงิน อีเมล หรือข้อมูลส่วนตัวจริง')}</li>
            <li className="flex gap-2.5"><Clock className="mt-0.5 size-4 shrink-0 text-saffron" aria-hidden />{tx('Demo data resets every night at 04:00 Bangkok time.', 'ข้อมูลสาธิตรีเซ็ตทุกคืนเวลา 04:00 น.')}</li>
            <li className="flex gap-2.5"><CreditCard className="mt-0.5 size-4 shrink-0 text-saffron" aria-hidden /><span>{tx('Test card', 'บัตรทดสอบ')} <span className="font-mono text-cream">{TEST_CARD.replace(/(\d{4})(?=\d)/g, '$1 ')}</span></span></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-cream/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-5 text-xs text-cream/50">
          <p>© 2026 Baan Saffron · {tx('a portfolio demo', 'เดโมผลงาน')}</p>
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-full border border-cream/15 px-4 text-sm font-bold text-cream/80 transition hover:border-saffron hover:text-cream">
            <ArrowUp className="size-4" aria-hidden />{tx('Back to top', 'กลับขึ้นด้านบน')}
          </button>
        </div>
      </div>
    </footer>
  );
}
