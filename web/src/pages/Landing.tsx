import { useState } from 'react';
import { Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { DEMO_PINS, TEST_CARD } from '../../../shared/config';
import { endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { cx } from '../lib/format';
import { savePin } from '../components/PinGate';
import { LangToggle, Logo, Spinner, useToast } from '../components/ui';

function useTx() {
  const { lang } = useLang();
  return (en: string, th: string) => (lang === 'th' ? th : en);
}

export default function Landing() {
  const tx = useTx();

  const roles = [
    { to: '/t/T3', icon: '📱', title: tx('Guest at Table 3', 'ลูกค้าโต๊ะ 3'), sub: tx('Scan-to-order menu, live tracker, games, split bill, mock pay', 'เมนูสแกนสั่ง ติดตามออเดอร์ เกม แยกบิล ชำระเงินจำลอง'), pin: null, tone: 'bg-chili text-white', primary: true },
    { to: '/kitchen', icon: '🔥', title: tx('Kitchen display', 'จอครัว'), sub: tx('Live tickets, colour timers, rush tags, sound', 'ตั๋วออเดอร์สด ตัวจับเวลาสี ป้ายด่วน เสียงแจ้งเตือน'), pin: DEMO_PINS.kitchen, tone: 'bg-kds-bg text-kds-text' },
    { to: '/staff', icon: '🛎️', title: tx('Waiter floor', 'หน้าร้าน / พนักงาน'), sub: tx('Floor plan, waiter calls, ready-to-serve, reset tables', 'ผังโต๊ะ การเรียกพนักงาน อาหารพร้อมเสิร์ฟ รีเซ็ตโต๊ะ'), pin: DEMO_PINS.staff, tone: 'bg-leaf text-white' },
    { to: '/admin', icon: '📊', title: tx('Owner dashboard', 'แดชบอร์ดเจ้าของร้าน'), sub: tx('Sales, top dishes, menu editor, printable table QR codes', 'ยอดขาย เมนูขายดี แก้ไขเมนู พิมพ์ QR โต๊ะ'), pin: DEMO_PINS.admin, tone: 'bg-saffron text-ink' },
  ];

  return (
    <div className="paper min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4">
        <Logo size={38} />
        <span className="leading-none">
          <span className="block font-display text-xl font-semibold">Baan Saffron</span>
          <span className="block text-[0.68rem] font-semibold tracking-[0.18em] text-muted uppercase">{tx('Restaurant OS · live demo', 'ระบบร้านอาหาร · เดโมสด')}</span>
        </span>
        <div className="ml-auto"><LangToggle /></div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16">
        <section className="grid items-center gap-8 pt-4 pb-10 lg:grid-cols-[1.1fr_1fr] lg:pt-10">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-dashed border-chili/50 bg-chili/5 px-3 py-1 text-xs font-bold text-chili">
              🧪 {tx('Fictional restaurant · mock payments only', 'ร้านสมมติ · ชำระเงินจำลองเท่านั้น')}
            </p>
            <h1 className="font-display text-[2.6rem] leading-[1.05] font-semibold sm:text-6xl">
              {tx('From QR scan to kitchen to paid bill,', 'จากสแกน QR ถึงครัว จนจ่ายบิล')}<br />
              <span className="text-chili">{tx('live, in one browser.', 'สด ๆ ในเบราว์เซอร์เดียว')}</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-cocoa">
              {tx(
                'A cloud ordering & management system for a Thai–Indian restaurant in Bangkok. Guests order from their table, the kitchen and waiters see it instantly, the owner sees the numbers.',
                'ระบบสั่งอาหารและจัดการร้านบนคลาวด์ของร้านอาหารไทย–อินเดียในกรุงเทพฯ ลูกค้าสั่งจากโต๊ะ ครัวและพนักงานเห็นทันที เจ้าของร้านเห็นตัวเลขทั้งหมด',
              )}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/demo" className="btn btn-primary text-base">▶ {tx('Watch an order flow live', 'ดูออเดอร์วิ่งแบบสด')}</Link>
              <Link to="/t/T3" className="btn btn-ghost text-base">📱 {tx('Order as Table 3', 'สั่งในฐานะโต๊ะ 3')}</Link>
            </div>
            <p className="mt-4 text-xs text-muted">
              React · Cloudflare Pages · Workers (Hono) · D1 · Durable Objects WebSockets
            </p>
          </div>

          <FlowDiagram />
        </section>

        <section aria-labelledby="try">
          <h2 id="try" className="mb-3 font-display text-2xl font-semibold">{tx('Try every screen', 'ลองทุกหน้าจอ')}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {roles.map((r) => (
              <Link key={r.to} to={r.to}
                className="card group flex flex-col overflow-hidden p-0 transition hover:-translate-y-0.5 hover:shadow-lift">
                <div className={cx('flex items-center justify-between px-4 py-3', r.tone)}>
                  <span className="text-3xl" aria-hidden>{r.icon}</span>
                  {r.pin ? <span className="rounded-full bg-black/20 px-2.5 py-1 font-mono text-sm font-bold tracking-widest">PIN {r.pin}</span>
                    : <span className="rounded-full bg-black/20 px-2.5 py-1 text-xs font-bold">{tx('No PIN', 'ไม่ต้องใช้ PIN')}</span>}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="font-display text-lg font-semibold">{r.title}</p>
                  <p className="mt-1 flex-1 text-sm text-muted">{r.sub}</p>
                  <p className="mt-3 text-sm font-bold text-chili group-hover:underline">{tx('Open', 'เปิด')} →</p>
                </div>
              </Link>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">
            {tx('Demo PINs', 'PIN สาธิต')}: {tx('Kitchen', 'ครัว')} <b className="font-mono text-ink">{DEMO_PINS.kitchen}</b> · {tx('Staff', 'พนักงาน')} <b className="font-mono text-ink">{DEMO_PINS.staff}</b> · {tx('Owner', 'เจ้าของ')} <b className="font-mono text-ink">{DEMO_PINS.admin}</b> {tx('(opens everything)', '(เปิดได้ทุกหน้า)')} · {tx('Test card', 'บัตรทดสอบ')} <b className="font-mono text-ink">{TEST_CARD.replace(/(\d{4})(?=\d)/g, '$1 ')}</b>
          </p>
        </section>

        <section aria-labelledby="walk" className="mt-12 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 id="walk" className="font-display text-2xl font-semibold">{tx('Demo walkthrough', 'ลองใช้งานทีละขั้น')}</h2>
            <p className="mt-1 text-sm text-muted">{tx('Open the split view (or put two windows side by side) and follow along.', 'เปิดมุมมองแบ่งจอ (หรือวางสองหน้าต่างข้างกัน) แล้วทำตาม')}</p>
            <Link to="/demo" className="btn btn-saffron mt-4">⧉ {tx('Open guest + kitchen side by side', 'เปิดลูกค้า + ครัว ข้างกัน')}</Link>
            <ResetDemo />
          </div>
          <ol className="space-y-2.5">
            {[
              [tx('Order', 'สั่ง'), tx('As Table 3, add Butter Chicken Panang (pick a spice level) and a Thai Tea Masala Chai, then send it to the kitchen.', 'ในโต๊ะ 3 เพิ่มแกงพะแนงไก่บัตเตอร์ (เลือกระดับเผ็ด) และชาไทยมาซาลา แล้วกดส่งเข้าครัว')],
              [tx('Kitchen', 'ครัว'), tx('The ticket appears on the kitchen display within a second, with a chime. Tap Start, then Done.', 'ตั๋วขึ้นที่จอครัวภายในหนึ่งวินาทีพร้อมเสียง กด เริ่มทำ แล้ว เสร็จ')],
              [tx('Track', 'ติดตาม'), tx('The guest’s tracker moves Received → Preparing → Ready by itself.', 'หน้าลูกค้าเปลี่ยนสถานะ รับออเดอร์ → กำลังทำ → พร้อมเสิร์ฟ เอง')],
              [tx('Serve', 'เสิร์ฟ'), tx('On the waiter floor, mark it Served. Try “Call waiter” from the phone, too.', 'ที่หน้าพนักงาน กด เสิร์ฟแล้ว และลองกด “เรียกพนักงาน” จากมือถือ')],
              [tx('Play & win', 'เล่นและรับรางวัล'), tx('Spin the wheel in “While you wait” for a coupon that lands on the bill.', 'หมุนวงล้อใน “ระหว่างรอ” รับคูปองที่ใช้กับบิลได้')],
              [tx('Pay', 'จ่าย'), tx('Split the bill by items, add a tip, pay one share by mock PromptPay and one by card 4242…', 'แยกบิลตามรายการ ใส่ทิป จ่ายส่วนหนึ่งด้วยพร้อมเพย์จำลอง อีกส่วนด้วยบัตร 4242…')],
              [tx('Close the loop', 'ปิดงาน'), tx('Print the receipt, leave a review, and watch sales and the review land on the owner dashboard.', 'พิมพ์ใบเสร็จ ให้รีวิว แล้วดูยอดขายและรีวิวขึ้นที่แดชบอร์ดเจ้าของร้าน')],
            ].map(([h, b], i) => (
              <li key={i} className="flex gap-3 rounded-2xl bg-paper/80 p-3 ring-1 ring-line">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink font-bold text-cream tabular">{i + 1}</span>
                <p className="text-sm"><b>{h}.</b> {b}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        {tx('Baan Saffron is fictional. No real payments, emails or personal data. Demo data resets nightly at 04:00 Bangkok time.', 'บ้านแซฟฟรอนเป็นร้านสมมติ ไม่มีการชำระเงิน อีเมล หรือข้อมูลส่วนตัวจริง ข้อมูลสาธิตรีเซ็ตทุกคืนเวลา 04:00 น.')}
      </footer>
    </div>
  );
}

/** A small, honest picture of the moving parts: each screen talks to one Worker, which writes D1 and pushes through the hub. */
function FlowDiagram() {
  const tx = useTx();
  const screens = [
    { icon: '📱', label: tx('Guest', 'ลูกค้า') },
    { icon: '🔥', label: tx('Kitchen', 'ครัว') },
    { icon: '🛎️', label: tx('Waiter', 'พนักงาน') },
    { icon: '📊', label: tx('Owner', 'เจ้าของ') },
  ];
  return (
    <div className="card relative overflow-hidden p-5" aria-label={tx('How it works', 'การทำงาน')}>
      <p className="text-xs font-bold tracking-[0.18em] text-muted uppercase">{tx('How it works', 'การทำงาน')}</p>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {screens.map((s) => (
          <div key={s.label} className="flex flex-col items-center rounded-2xl bg-sand/70 py-3 text-center">
            <span className="text-2xl" aria-hidden>{s.icon}</span>
            <span className="mt-1 text-xs font-bold">{s.label}</span>
          </div>
        ))}
      </div>
      <div className="my-2 flex justify-around text-muted" aria-hidden>{'↕↕↕↕'.split('').map((a, i) => <span key={i}>{a}</span>)}</div>
      <div className="rounded-2xl bg-ink p-4 text-cream">
        <p className="font-bold">⚡ {tx('Cloudflare Worker API', 'Cloudflare Worker API')}</p>
        <p className="text-xs text-cream/70">{tx('Validates every order and price on the server', 'ตรวจสอบออเดอร์และราคาทุกครั้งที่เซิร์ฟเวอร์')}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-white/10 p-2.5"><b>🗄️ D1</b><br /><span className="text-cream/70">{tx('Menu, orders, bills', 'เมนู ออเดอร์ บิล')}</span></div>
          <div className="rounded-xl bg-white/10 p-2.5"><b>📡 Durable Object</b><br /><span className="text-cream/70">{tx('WebSocket push (3 s polling fallback)', 'ส่งผ่าน WebSocket (สำรองด้วยโพลทุก 3 วิ)')}</span></div>
        </div>
      </div>
    </div>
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
      savePin('admin', pin);
      toast(tx('Demo data reset: fresh week of history and busy tables', 'รีเซ็ตแล้ว: ประวัติ 1 สัปดาห์และโต๊ะที่มีลูกค้าใหม่'));
      await qc.invalidateQueries();
      setOpen(false);
      setPin('');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Error', 'error');
    } finally { setBusy(false); }
  };
  return (
    <div className="mt-6 rounded-2xl border border-dashed border-line p-4">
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
