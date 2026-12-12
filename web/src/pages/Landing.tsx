import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { DEMO_PINS, TEST_CARD } from '../../../shared/config';
import { endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { baht, cx } from '../lib/format';
import { CountUp, FoodArt, LangToggle, Logo, Reveal, Spinner, Steam, useToast } from '../components/ui';
import { BarChart3, BellRing, ChefHat, ConciergeBell, CreditCard, Database, Flame, KeyRound, MapPin, Radio, RotateCw, ShoppingBag, Smartphone, TrendingUp, Zap, type LucideIcon } from 'lucide-react';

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
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,transparent_0%,rgb(22_10_26/.55)_70%)]" />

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
  { emoji: '🍲', color: '#E07B3C', name: { en: 'Butter Chicken Panang', th: 'พะแนงไก่บัตเตอร์' }, opt: { en: 'Thai hot · Large', th: 'เผ็ดแบบไทย · ใหญ่' }, price: 299 },
  { emoji: '🥭', color: '#F0B35A', name: { en: 'Mango Lassi', th: 'ลัสซี่มะม่วง' }, opt: { en: 'Large · Oat milk', th: 'ใหญ่ · นมโอ๊ต' }, price: 119 },
  { emoji: '🍜', color: '#D9672E', name: { en: 'Pad Thai Makhani', th: 'ผัดไทยมาคานี' }, opt: { en: 'Medium · + Prawns', th: 'กลาง · + กุ้ง' }, price: 279 },
  { emoji: '🥟', color: '#C98B2B', name: { en: 'Larb Samosa', th: 'ซาโมซ่าลาบ' }, opt: { en: 'Mild', th: 'ไม่เผ็ด' }, price: 139 },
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
        <div className="rounded-2xl border border-white/10 bg-[#17191e]/95 p-3.5 text-kds-text shadow-[0_30px_60px_-20px_rgba(0,0,0,.8)] backdrop-blur">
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
function Screens() {
  const tx = useTx();
  return (
    <section className="paper relative px-4 py-20 sm:py-24" aria-labelledby="screens">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <p className="text-xs font-bold tracking-[0.25em] text-chili uppercase">{tx('Four screens · one kitchen', 'สี่หน้าจอ · ครัวเดียว')}</p>
          <h2 id="screens" className="mt-2 max-w-2xl font-display text-4xl leading-tight font-semibold sm:text-5xl">{tx('Open any screen. They all talk to each other.', 'เปิดหน้าจอไหนก็ได้ ทุกจอเชื่อมกันหมด')}</h2>
        </Reveal>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-[1.25fr_1fr_1fr] lg:grid-rows-[auto_auto]">
          <Reveal className="lg:row-span-2">
            <ScreenCard to="/t/T3" pin={null} tall gradient="from-chili via-[#c0503a] to-lotus" icon={Smartphone}
              title={tx('Guest at Table 3', 'ลูกค้าโต๊ะ 3')}
              body={tx('The menu in two languages, with options, combos and a cart shared by the whole table. Live order tracking, mini-games, a prize wheel, split bills and mock PromptPay.', 'เมนูสองภาษา ตัวเลือก คอมโบ ตะกร้าที่ทั้งโต๊ะเห็นร่วมกัน ติดตามออเดอร์สด เกม วงล้อรางวัล แยกบิล และพร้อมเพย์จำลอง')}
              tags={[tx('Mobile-first', 'ออกแบบเพื่อมือถือ'), 'EN / ไทย', tx('Split bill', 'แยกบิล')]} />
          </Reveal>
          <Reveal delay={80}>
            <ScreenCard to="/kitchen" pin={DEMO_PINS.kitchen} gradient="from-[#0c0d10] via-[#1d2129] to-[#30343e]" icon={Flame}
              title={tx('Kitchen display', 'จอครัว')} body={tx('Tickets arrive with a chime, and timers turn yellow at 10 min and red at 15.', 'ตั๋วเข้าพร้อมเสียง ตัวจับเวลาเป็นสีเหลืองที่ 10 นาที แดงที่ 15')} />
          </Reveal>
          <Reveal delay={160}>
            <ScreenCard to="/staff" pin={DEMO_PINS.staff} gradient="from-leaf via-[#4d6a2f] to-teal" icon={ConciergeBell}
              title={tx('Waiter floor', 'หน้าร้าน')} body={tx('A live floor plan with waiter calls and dishes ready to serve.', 'ผังโต๊ะสด การเรียกพนักงาน และอาหารพร้อมเสิร์ฟ')} />
          </Reveal>
          <Reveal delay={240} className="md:col-span-2">
            <ScreenCard to="/admin" pin={DEMO_PINS.admin} wide gradient="from-saffron via-mango to-turmeric" dark icon={BarChart3}
              title={tx('Owner dashboard', 'แดชบอร์ดเจ้าของร้าน')}
              body={tx('Sales, top dishes, prep times and reviews. Edit the menu, mark a dish sold out across every phone, and print the table QR codes.', 'ยอดขาย เมนูขายดี เวลาเตรียม รีวิว แก้เมนู ตั้งเมนูหมดทุกมือถือทันที และพิมพ์ QR โต๊ะ')} />
          </Reveal>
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

function ScreenCard({ to, pin, title, body, icon: I, gradient, tags, tall = false, wide = false, dark = false }: {
  to: string; pin: string | null; title: string; body: string; icon: LucideIcon; gradient: string; tags?: string[]; tall?: boolean; wide?: boolean; dark?: boolean;
}) {
  const tx = useTx();
  return (
    <Link to={to} className={cx('glow-ring group lift flex h-full overflow-hidden rounded-[1.6rem] bg-paper shadow-soft', wide ? 'flex-col sm:flex-row' : 'flex-col')}>
      <div className={cx('grain relative shrink-0 overflow-hidden bg-gradient-to-br', gradient, tall ? 'h-56 lg:h-72' : wide ? 'h-36 sm:h-auto sm:w-56' : 'h-36')}>
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,.35) 0 1px, transparent 1px 16px)' }} />
        <span className={cx('absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_10px_20px_rgba(0,0,0,.35)] transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6', dark ? 'text-ink' : 'text-white')} aria-hidden><I className={tall ? 'size-24' : 'size-16'} strokeWidth={1.5} /></span>
        <span className={cx('absolute top-3 right-3 z-10 rounded-full px-2.5 py-1 font-mono text-xs font-bold tracking-widest backdrop-blur', dark ? 'bg-ink/15 text-ink' : 'bg-black/25 text-white')}>
          {pin ? `PIN ${pin}` : tx('No PIN', 'ไม่ต้องใช้ PIN')}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="font-display text-2xl font-semibold">{title}</p>
        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{body}</p>
        {tags && <div className="mt-4 flex flex-wrap gap-1.5">{tags.map((x) => <span key={x} className="rounded-full bg-sand px-2.5 py-1 text-xs font-bold text-cocoa">{x}</span>)}</div>}
        <p className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-chili">{tx('Open', 'เปิด')} <span className="transition-transform group-hover:translate-x-1">→</span></p>
      </div>
    </Link>
  );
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
  const accent = { guest: '#E2557F', staff: '#7CC7F0', worker: '#F6C453', hub: '#E2557F', db: '#7CC7F0' } as const;
  const paths = vertical
    ? [
      { d: 'M95 94 C 95 160, 180 150, 180 206', c: '#F6C453' },
      { d: 'M265 94 C 265 160, 180 150, 180 206', c: '#F6C453' },
      { d: 'M180 274 C 180 340, 95 330, 95 386', c: '#E2557F' },
      { d: 'M180 274 C 180 340, 265 330, 265 386', c: '#7CC7F0' },
      { d: 'M14 400 C 2 320, 2 160, 14 80', c: '#E2557F' },
    ]
    : [
      { d: 'M200 90 C 290 90, 300 170, 390 170', c: '#F6C453' },
      { d: 'M200 250 C 290 250, 300 170, 390 170', c: '#F6C453' },
      { d: 'M550 170 C 600 170, 600 90, 640 90', c: '#E2557F' },
      { d: 'M550 170 C 600 170, 600 250, 640 250', c: '#7CC7F0' },
      { d: 'M800 90 C 870 90, 870 20, 450 20 C 120 20, 120 40, 120 56', c: '#E2557F' },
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
            <rect x="-80" y="-34" width="160" height="68" rx="18" fill="#2b1331" stroke={accent[k]} strokeOpacity=".7" />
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
  const steps: [LucideIcon, string, string][] = [
    [ShoppingBag, tx('Order', 'สั่ง'), tx('As Table 3, add Butter Chicken Panang (pick a spice level) and a Thai Tea Masala Chai, then send it to the kitchen.', 'ในโต๊ะ 3 เพิ่มแกงพะแนงไก่บัตเตอร์ (เลือกระดับเผ็ด) และชาไทยมาซาลา แล้วกดส่งเข้าครัว')],
    [BellRing, tx('Kitchen', 'ครัว'), tx('The ticket appears on the kitchen display within a second, with a chime. Tap Start, then Ready.', 'ตั๋วขึ้นจอครัวภายในหนึ่งวินาทีพร้อมเสียง กด เริ่มทำ แล้ว พร้อม')],
    [MapPin, tx('Track', 'ติดตาม'), tx('The guest’s tracker moves Received → Preparing → Ready by itself.', 'หน้าลูกค้าเปลี่ยนสถานะ รับแล้ว → กำลังทำ → พร้อม เอง')],
    [ConciergeBell, tx('Serve', 'เสิร์ฟ'), tx('On the waiter floor, mark it Served. Try “Call waiter” from the phone too.', 'ที่หน้าพนักงาน กด เสิร์ฟแล้ว และลองกด “เรียกพนักงาน” จากมือถือ')],
    [RotateCw, tx('Play & win', 'เล่นและรับรางวัล'), tx('Spin the wheel in “While you wait” to win a coupon that comes off the bill.', 'หมุนวงล้อใน “ระหว่างรอ” รับคูปองใช้กับบิล')],
    [CreditCard, tx('Pay', 'จ่าย'), tx('Split the bill by items, add a tip, then pay one share by mock PromptPay and one by card 4242…', 'แยกบิลตามรายการ ใส่ทิป จ่ายส่วนหนึ่งด้วยพร้อมเพย์จำลอง อีกส่วนด้วยบัตร 4242…')],
    [TrendingUp, tx('Close the loop', 'ปิดงาน'), tx('Print the receipt, leave a review, and watch the sale land on the owner dashboard.', 'พิมพ์ใบเสร็จ ให้รีวิว แล้วดูยอดขายขึ้นแดชบอร์ดเจ้าของร้าน')],
  ];
  return (
    <section className="paper px-4 py-20 sm:py-24" aria-labelledby="walk">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.3fr]">
        <Reveal>
          <div className="lg:sticky lg:top-10">
            <p className="text-xs font-bold tracking-[0.25em] text-chili uppercase">{tx('Two-minute tour', 'ทัวร์สองนาที')}</p>
            <h2 id="walk" className="mt-2 font-display text-4xl leading-tight font-semibold sm:text-5xl">{tx('Follow one order from start to finish.', 'ตามออเดอร์หนึ่งจานตั้งแต่ต้นจนจบ')}</h2>
            <p className="mt-3 text-cocoa">{tx('Open the split view to watch the phone and the kitchen together, or use two devices.', 'เปิดมุมมองแบ่งจอเพื่อดูมือถือกับครัวพร้อมกัน หรือใช้สองเครื่อง')}</p>
            <Link to="/demo" className="btn btn-primary mt-6 px-6 py-3.5">⧉ {tx('Open guest + kitchen side by side', 'เปิดลูกค้า + ครัว ข้างกัน')}</Link>
            <ResetDemo />
          </div>
        </Reveal>
        <ol className="relative space-y-4 before:absolute before:top-4 before:bottom-4 before:left-[1.35rem] before:w-0.5 before:bg-gradient-to-b before:from-saffron before:via-chili before:to-lotus">
          {steps.map(([StepIcon, h, b], i) => (
            <Reveal as="li" key={i} delay={i * 60} className="relative flex gap-4">
              <span className="relative z-10 grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-plum to-[#5a2146] text-turmeric shadow-lift ring-4 ring-cream"><StepIcon className="size-5" aria-hidden /></span>
              <div className="card lift flex-1 p-4">
                <p className="text-xs font-bold tracking-widest text-muted uppercase tabular">{tx('Step', 'ขั้นที่')} {i + 1}</p>
                <p className="font-display text-xl font-semibold">{h}</p>
                <p className="mt-0.5 text-sm text-cocoa">{b}</p>
              </div>
            </Reveal>
          ))}
        </ol>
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
  return (
    <footer className="bg-plum-deep px-4 py-10 text-center text-cream/60">
      <Logo size={36} className="mx-auto opacity-90" />
      <p className="mt-3 font-display text-lg text-cream">Baan Saffron <span className="text-cream/50">· บ้านแซฟฟรอน</span></p>
      <p className="mx-auto mt-2 max-w-lg text-xs">{tx('Baan Saffron is fictional. No real payments, emails or personal data. Demo data resets nightly at 04:00 Bangkok time.', 'บ้านแซฟฟรอนเป็นร้านสมมติ ไม่มีการชำระเงิน อีเมล หรือข้อมูลส่วนตัวจริง ข้อมูลสาธิตรีเซ็ตทุกคืนเวลา 04:00 น.')}</p>
    </footer>
  );
}
