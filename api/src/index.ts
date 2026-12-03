import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import { createMiddleware } from 'hono/factory';
import { LiveHub } from './hub';
import { buildSeed } from './seed';
import { refreshCount, shouldRefresh, STALE_AFTER_MS } from './fresh';
import {
  getFloor, getItemsByIds, getKitchenOrders, getLiveSession, getMenu, getOpenBill, getSession, getSessionView, getStats,
  loadOrders, syncOrderStatus, toMenuItem, toPart,
} from './db';
import {
  BAHT_PER_POINT, bkkDateLabel, DECLINE_CARD, DEMO_PINS, MAX_LINES_PER_ORDER, MAX_QTY_PER_LINE, MAX_SPLIT_PEOPLE, REDEEM_POINTS,
  REDEEM_VALUE, SPIN_PRIZES, TABLE_IDS, TEST_CARD, type Role,
} from '../../shared/config';
import { computeTotals, pointsFor, PricingError, resolveOptions, splitByItems, splitEqual, unitsOf, unitPrice } from '../../shared/pricing';
import type { CallReason, MenuItem, OptionSelection } from '../../shared/types';

export { LiveHub };

export interface Env {
  DB: D1Database;
  HUB: DurableObjectNamespace<LiveHub>;
  KITCHEN_PIN?: string;
  STAFF_PIN?: string;
  ADMIN_PIN?: string;
}
type AppEnv = { Bindings: Env; Variables: { role: Role } };
type C = Context<AppEnv>;

const app = new Hono<AppEnv>().basePath('/api');

app.use('*', cors({ origin: '*', allowHeaders: ['Content-Type', 'x-pin'], allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'], maxAge: 86400 }));
app.use('*', async (c, next) => {
  await next();
  if (!c.res.headers.has('Cache-Control')) c.res.headers.set('Cache-Control', 'no-store');
});

app.onError((e, c) => {
  if (e instanceof PricingError) return c.json({ error: e.message, code: 'invalid' }, 400);
  console.error(e);
  return c.json({ error: 'Something went wrong on our side', code: 'server' }, 500);
});
app.notFound((c) => c.json({ error: 'Not found', code: 'not_found' }, 404));

// ── helpers ────────────────────────────────────────────────────────────────
const uid = (p: string) => `${p}_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;
const fail = (c: C, status: 400 | 401 | 402 | 404 | 409 | 410, error: string, code: string, extra: Record<string, unknown> = {}) =>
  c.json({ error, code, ...extra }, status);
const body = async (c: C): Promise<Record<string, any>> => {
  try { const b = await c.req.json(); return b && typeof b === 'object' ? b : {}; } catch { return {}; }
};
const ALL_CHANNELS = ['kitchen', 'staff', 'admin', ...TABLE_IDS.map((t) => `table:${t}`)];

function notify(c: C, channels: string[], type: string, extra: Record<string, unknown> = {}) {
  const hub = c.env.HUB.get(c.env.HUB.idFromName('baan-saffron'));
  c.executionCtx.waitUntil(hub.broadcast(channels, { type, ...extra, at: Date.now() }).catch((e) => console.error('broadcast', e)));
}

function pins(env: Env): Record<Role, string> {
  return { kitchen: env.KITCHEN_PIN || DEMO_PINS.kitchen, staff: env.STAFF_PIN || DEMO_PINS.staff, admin: env.ADMIN_PIN || DEMO_PINS.admin };
}
function roleFor(env: Env, pin: string | undefined): Role | null {
  if (!pin) return null;
  const p = pins(env);
  return (Object.keys(p) as Role[]).find((r) => p[r] === pin) ?? null;
}
const requireRole = (...roles: Role[]) => createMiddleware<AppEnv>(async (c, next) => {
  const role = roleFor(c.env, c.req.header('x-pin'));
  if (!role || (role !== 'admin' && !roles.includes(role))) return fail(c, 401, 'PIN required', 'pin');
  c.set('role', role);
  await next();
});

async function nextCounter(db: D1Database, key: string, start: number): Promise<number> {
  const r = await db.prepare(`INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1 RETURNING value`)
    .bind(key, String(start)).first<{ value: string }>();
  return Number(r?.value ?? start);
}

async function reseed(db: D1Database, now = Date.now()) {
  const stmts = buildSeed(now);
  await db.batch(stmts.map((s) => db.prepare(s)));
  return stmts.length;
}

// Newest guest or staff action. Only columns the seed always sets at or before its own "now"
// (closed_at and reviews can land a few minutes after it, so they are left out).
const LAST_ACTIVITY_SQL = `SELECT MAX(t) AS t FROM (
  SELECT MAX(MAX(created_at, COALESCE(started_at, 0), COALESCE(ready_at, 0), COALESCE(served_at, 0))) AS t FROM orders
  UNION ALL SELECT MAX(MAX(created_at, COALESCE(ack_at, 0), COALESCE(resolved_at, 0))) FROM waiter_calls
  UNION ALL SELECT MAX(MAX(started_at, COALESCE(paid_at, 0))) FROM sessions
  UNION ALL SELECT MAX(paid_at) FROM bill_parts)`;

/** Reseeds the demo when its live floor has gone stale and nobody is using it (see fresh.ts). */
async function refreshIfStale(c: C) {
  const db = c.env.DB;
  const now = Date.now();
  const seeded = await db.prepare("SELECT value FROM meta WHERE key = 'seeded_at'").first<{ value: string }>();
  if (!seeded || now - Number(seeded.value) < STALE_AFTER_MS) return; // the common case: one small read
  const seededAt = Number(seeded.value);
  const [act, auto] = await db.batch<{ t?: number | null; value?: string }>([
    db.prepare(LAST_ACTIVITY_SQL),
    db.prepare("SELECT value FROM meta WHERE key = 'auto_refresh'"),
  ]);
  const t = act.results[0]?.t ?? null;
  const today = bkkDateLabel(now);
  const refreshedToday = refreshCount(auto.results[0]?.value, today);
  if (!shouldRefresh({ now, seededAt, lastActivity: t !== null && t > seededAt ? t : null, refreshedToday })) return;
  // Claim the refresh, so visitors arriving at the same moment don't all reseed.
  const won = await db.prepare("UPDATE meta SET value = ? WHERE key = 'seeded_at' AND value = ? RETURNING key")
    .bind(String(now), seeded.value).first();
  if (!won) return;
  await reseed(db, now);
  await db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('auto_refresh', ?)").bind(`${today} ${refreshedToday + 1}`).run();
  notify(c, ALL_CHANNELS, 'demo.reset');
}

app.use('*', async (c, next) => {
  if (c.req.method === 'GET' && !c.req.path.endsWith('/health')) {
    await refreshIfStale(c).catch((e) => console.error('auto refresh', e));
  }
  await next();
});

// ── public ─────────────────────────────────────────────────────────────────
app.get('/health', async (c) => {
  const r = await c.env.DB.prepare("SELECT value FROM meta WHERE key = 'seeded_at'").first<{ value: string }>();
  return c.json({ ok: true, now: Date.now(), seededAt: r ? Number(r.value) : null });
});

app.post('/auth', async (c) => {
  const { pin, role } = await body(c);
  const got = roleFor(c.env, typeof pin === 'string' ? pin : undefined);
  if (!got || (got !== 'admin' && got !== role)) return fail(c, 401, 'Wrong PIN', 'pin');
  return c.json({ ok: true, role: got });
});

app.get('/menu', async (c) => c.json(await getMenu(c.env.DB)));

app.post('/tables/:tableId/session', async (c) => {
  const tableId = c.req.param('tableId').toUpperCase();
  if (!(TABLE_IDS as readonly string[]).includes(tableId)) return fail(c, 404, 'No such table', 'no_table');
  let s = await getLiveSession(c.env.DB, tableId);
  if (!s) {
    await c.env.DB.prepare("INSERT OR IGNORE INTO sessions (id, table_id, status, started_at) VALUES (?, ?, 'open', ?)").bind(uid('s'), tableId, Date.now()).run();
    s = await getLiveSession(c.env.DB, tableId);
    notify(c, ['staff', 'admin'], 'table.opened', { tableId });
  }
  return c.json(await getSessionView(c.env.DB, s!.id));
});

app.get('/sessions/:sid', async (c) => {
  const view = await getSessionView(c.env.DB, c.req.param('sid'));
  return view ? c.json(view) : fail(c, 404, 'Session not found', 'no_session');
});

app.post('/sessions/:sid/orders', async (c) => {
  const db = c.env.DB;
  const session = await getSession(db, c.req.param('sid'));
  if (!session) return fail(c, 404, 'Session not found', 'no_session');
  if (session.status !== 'open') return fail(c, 409, 'This table is closed for new orders.', 'session_closed');
  const b = await body(c);
  const lines: { itemId: string; qty: number; options?: OptionSelection; note?: string }[] = Array.isArray(b.lines) ? b.lines : [];
  if (!lines.length) return fail(c, 400, 'Your cart is empty', 'empty');
  if (lines.length > MAX_LINES_PER_ORDER) return fail(c, 400, `At most ${MAX_LINES_PER_ORDER} lines per order`, 'too_big');
  for (const l of lines) {
    if (typeof l?.itemId !== 'string' || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY_PER_LINE) return fail(c, 400, 'Invalid cart line', 'invalid');
  }
  const bill = await getOpenBill(db, session.id);
  if (bill?.parts.some((p) => p.status === 'paid')) return fail(c, 409, 'Payment has started — please finish paying first.', 'payment_in_progress');

  const menu = await getItemsByIds(db, [...new Set(lines.map((l) => l.itemId))]);
  const byId = new Map(menu.map((m) => [m.id, m]));
  const unavailable = lines.filter((l) => { const m = byId.get(l.itemId); return !m || !m.available || m.hidden; }).map((l) => l.itemId);
  if (unavailable.length) return fail(c, 409, 'Some items just sold out', 'unavailable', { items: [...new Set(unavailable)] });

  const comboNames = new Map((await getItemsByIds(db, [...new Set(menu.flatMap((m) => m.comboItems))])).map((m) => [m.id, m.name]));
  const now = Date.now();
  const orderId = uid('o');
  const rows = lines.map((l) => {
    const m = byId.get(l.itemId) as MenuItem;
    const options = resolveOptions(m, l.options ?? {});
    const unit = unitPrice(m, options);
    const note = typeof l.note === 'string' ? l.note.trim().slice(0, 140) || null : null;
    return [uid('oi'), orderId, m.id, m.categoryId, m.name.en, m.name.th, l.qty, unit, unit * l.qty, JSON.stringify(options),
      JSON.stringify(m.comboItems.map((id) => comboNames.get(id)).filter(Boolean)), note, 'received'];
  });
  const subtotal = rows.reduce((s, r) => s + (r[8] as number), 0);
  const number = await nextCounter(db, 'order_no', 1001);
  const note = typeof b.note === 'string' ? b.note.trim().slice(0, 200) || null : null;

  const stmts = [
    db.prepare('INSERT INTO orders (id, number, session_id, table_id, status, rush, note, subtotal, created_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)')
      .bind(orderId, number, session.id, session.tableId, 'received', note, subtotal, now),
  ];
  for (let i = 0; i < rows.length; i += 7) {
    const chunk = rows.slice(i, i + 7);
    stmts.push(db.prepare(`INSERT INTO order_items (id, order_id, item_id, category_id, name_en, name_th, qty, unit_price, line_total, options_json, combo_json, note, status)
      VALUES ${chunk.map(() => '(?,?,?,?,?,?,?,?,?,?,?,?,?)').join(',')}`).bind(...chunk.flat()));
  }
  stmts.push(db.prepare('UPDATE sessions SET points = points + ? WHERE id = ?').bind(pointsFor(subtotal, BAHT_PER_POINT), session.id));
  if (bill) stmts.push(db.prepare("UPDATE bills SET status = 'void' WHERE id = ?").bind(bill.id)); // bill is stale now
  await db.batch(stmts);

  notify(c, ['kitchen', 'staff', 'admin', `table:${session.tableId}`], 'order.created', { tableId: session.tableId, orderId });
  const [order] = await loadOrders(db, 'id = ?', orderId);
  return c.json({ order, pointsEarned: pointsFor(subtotal, BAHT_PER_POINT) }, 201);
});

const REASONS: CallReason[] = ['water', 'cutlery', 'help', 'bill'];
app.post('/sessions/:sid/calls', async (c) => {
  const db = c.env.DB;
  const session = await getSession(db, c.req.param('sid'));
  if (!session || session.status === 'closed') return fail(c, 404, 'Session not found', 'no_session');
  const { reason } = await body(c);
  if (!REASONS.includes(reason)) return fail(c, 400, 'Pick a reason', 'invalid');
  const existing = await db.prepare("SELECT id FROM waiter_calls WHERE session_id = ? AND reason = ? AND status != 'resolved'").bind(session.id, reason).first();
  if (!existing) {
    await db.prepare("INSERT INTO waiter_calls (id, session_id, table_id, reason, status, created_at) VALUES (?, ?, ?, ?, 'open', ?)")
      .bind(uid('w'), session.id, session.tableId, reason, Date.now()).run();
    notify(c, ['staff', `table:${session.tableId}`], 'call.created', { tableId: session.tableId });
  }
  return c.json({ ok: true, duplicate: !!existing });
});

app.post('/sessions/:sid/spin', async (c) => {
  const db = c.env.DB;
  const session = await getSession(db, c.req.param('sid'));
  if (!session || session.status !== 'open') return fail(c, 409, 'Table is not open', 'session_closed');
  const ordered = await db.prepare("SELECT COUNT(*) AS n FROM orders WHERE session_id = ? AND status != 'cancelled'").bind(session.id).first<{ n: number }>();
  if (!ordered?.n) return fail(c, 409, 'Place an order first to unlock the wheel', 'need_order');
  const claim = await db.prepare('UPDATE sessions SET spun = 1 WHERE id = ? AND spun = 0').bind(session.id).run();
  if (!claim.meta.changes) return fail(c, 409, 'You already spun the wheel this visit', 'already_spun');

  const total = SPIN_PRIZES.reduce((s, p) => s + p.weight, 0);
  let roll = (crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * total;
  let prizeIndex = 0;
  for (let i = 0; i < SPIN_PRIZES.length; i++) { roll -= SPIN_PRIZES[i].weight; if (roll < 0) { prizeIndex = i; break; } }
  const prize = SPIN_PRIZES[prizeIndex];
  if (prize.kind === 'points') {
    await db.prepare('UPDATE sessions SET points = points + ? WHERE id = ?').bind(prize.value, session.id).run();
  } else {
    await db.prepare("INSERT INTO coupons (id, session_id, source, kind, value, label_en, label_th, used, created_at) VALUES (?, ?, 'spin', ?, ?, ?, ?, 0, ?)")
      .bind(uid('c'), session.id, prize.kind, prize.value, prize.label.en, prize.label.th, Date.now()).run();
  }
  notify(c, [`table:${session.tableId}`, 'kitchen'], 'reward.won', { tableId: session.tableId });
  return c.json({ prizeIndex, prize });
});

app.post('/sessions/:sid/redeem', async (c) => {
  const db = c.env.DB;
  const session = await getSession(db, c.req.param('sid'));
  if (!session) return fail(c, 404, 'Session not found', 'no_session');
  const r = await db.prepare("UPDATE sessions SET points = points - ? WHERE id = ? AND points >= ? AND status = 'open'").bind(REDEEM_POINTS, session.id, REDEEM_POINTS).run();
  if (!r.meta.changes) return fail(c, 409, `You need ${REDEEM_POINTS} points`, 'not_enough');
  await db.prepare("INSERT INTO coupons (id, session_id, source, kind, value, label_en, label_th, used, created_at) VALUES (?, ?, 'points', 'amount', ?, ?, ?, 0, ?)")
    .bind(uid('c'), session.id, REDEEM_VALUE, `฿${REDEEM_VALUE} off (points)`, `ลด ฿${REDEEM_VALUE} (แลกแต้ม)`, Date.now()).run();
  notify(c, [`table:${session.tableId}`, 'kitchen'], 'reward.redeemed', { tableId: session.tableId });
  return c.json({ ok: true });
});

app.post('/sessions/:sid/bill', async (c) => {
  const db = c.env.DB;
  const view = await getSessionView(db, c.req.param('sid'));
  if (!view) return fail(c, 404, 'Session not found', 'no_session');
  const { session } = view;
  if (session.status !== 'open') return fail(c, 409, 'This bill is already paid', 'session_closed');
  const lines = view.orders.flatMap((o) => o.items);
  if (!lines.length) return fail(c, 409, 'Nothing to pay yet', 'empty');
  if (view.bill?.parts.some((p) => p.status === 'paid')) return fail(c, 409, 'Payment has started — this split can’t change now', 'payment_in_progress');

  const b = await body(c);
  const coupon = b.couponId ? view.coupons.find((x) => x.id === b.couponId && !x.used) : null;
  if (b.couponId && !coupon) return fail(c, 400, 'That coupon can’t be used', 'invalid');
  const tip = b.tip && typeof b.tip === 'object' && ('pct' in b.tip ? { pct: Number(b.tip.pct) } : { amount: Number(b.tip.amount) });
  const totals = computeTotals(lines, coupon ?? null, tip || { pct: 0 });

  const split = b.split && typeof b.split === 'object' ? b.split : { mode: 'none' };
  const people = Number(split.people);
  let shares: { amount: number; units: string[] }[];
  if (split.mode === 'equal') {
    if (!(Number.isInteger(people) && people >= 2 && people <= MAX_SPLIT_PEOPLE)) return fail(c, 400, `Split between 2 and ${MAX_SPLIT_PEOPLE} people`, 'invalid');
    shares = splitEqual(totals.total, people).map((amount) => ({ amount, units: [] }));
  } else if (split.mode === 'items') {
    if (!(Number.isInteger(people) && people >= 2 && people <= MAX_SPLIT_PEOPLE)) return fail(c, 400, `Split between 2 and ${MAX_SPLIT_PEOPLE} people`, 'invalid');
    shares = splitByItems(unitsOf(lines), split.assign ?? {}, people, totals);
  } else {
    shares = [{ amount: totals.total, units: [] }];
  }
  const mode = split.mode === 'equal' || split.mode === 'items' ? split.mode : 'none';
  const now = Date.now();
  const billId = uid('b');
  const seq = await nextCounter(db, 'receipt_seq', 1);
  const receiptNo = `BS-${bkkDateLabel(now).replace(/-/g, '')}-${String(seq).padStart(4, '0')}`;
  const stmts = [
    db.prepare("INSERT INTO bills (id, session_id, receipt_no, subtotal, discount, coupon_id, tip_pct, tip, total, split_mode, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)")
      .bind(billId, session.id, receiptNo, totals.subtotal, totals.discount, coupon?.id ?? null, totals.tipPct, totals.tip, totals.total, mode, now),
    ...shares.map((s, i) => db.prepare("INSERT INTO bill_parts (id, bill_id, idx, label, amount, units_json, status) VALUES (?, ?, ?, ?, ?, ?, 'pending')")
      .bind(uid('bp'), billId, i, shares.length > 1 ? `Person ${i + 1}` : 'Full bill', s.amount, JSON.stringify(s.units))),
  ];
  if (view.bill) stmts.unshift(db.prepare("UPDATE bills SET status = 'void' WHERE id = ?").bind(view.bill.id));
  await db.batch(stmts);
  notify(c, ['staff', `table:${session.tableId}`], 'bill.created', { tableId: session.tableId });
  return c.json(await getOpenBill(db, session.id), 201);
});

async function loadPart(db: D1Database, pid: string) {
  const part = await db.prepare('SELECT * FROM bill_parts WHERE id = ?').bind(pid).first();
  if (!part) return null;
  const bill = await db.prepare('SELECT * FROM bills WHERE id = ?').bind(part.bill_id).first<Record<string, any>>();
  const session = bill ? await getSession(db, bill.session_id) : null;
  return bill && session ? { part: toPart(part), bill, session } : null;
}

app.get('/pay/:pid', async (c) => {
  const p = await loadPart(c.env.DB, c.req.param('pid'));
  if (!p) return fail(c, 404, 'Payment not found', 'no_payment');
  return c.json({ part: p.part, tableId: p.session.tableId, sessionId: p.session.id, receiptNo: p.bill.receipt_no, billStatus: p.bill.status, billTotal: p.bill.total });
});

function checkCard(card: any): { ok: true; last4: string } | { ok: false; error: string; code: string } {
  const number = String(card?.number ?? '').replace(/\D/g, '');
  const exp = String(card?.exp ?? '').replace(/\s/g, '');
  const cvc = String(card?.cvc ?? '');
  if (!/^\d{16}$/.test(number)) return { ok: false, error: 'Card number must be 16 digits', code: 'card_number' };
  const m = /^(0[1-9]|1[0-2])\/?(\d{2})$/.exec(exp);
  if (!m) return { ok: false, error: 'Expiry must look like MM/YY', code: 'card_exp' };
  const expEnd = Date.UTC(2000 + Number(m[2]), Number(m[1]), 1);
  if (expEnd <= Date.now()) return { ok: false, error: 'This card has expired', code: 'card_exp' };
  if (!/^\d{3,4}$/.test(cvc)) return { ok: false, error: 'CVC must be 3 or 4 digits', code: 'card_cvc' };
  if (number === DECLINE_CARD) return { ok: false, error: 'Card declined (this is the test decline card)', code: 'card_declined' };
  if (number !== TEST_CARD) return { ok: false, error: 'Demo mode: use the test card 4242 4242 4242 4242', code: 'card_declined' };
  return { ok: true, last4: number.slice(-4) };
}

app.post('/pay/:pid', async (c) => {
  const db = c.env.DB;
  const p = await loadPart(db, c.req.param('pid'));
  if (!p) return fail(c, 404, 'Payment not found', 'no_payment');
  if (p.bill.status === 'void') return fail(c, 410, 'This bill changed — please open the latest bill', 'bill_void');
  if (p.part.status === 'paid') return c.json({ ok: true, alreadyPaid: true, billPaid: p.bill.status === 'paid' });
  const b = await body(c);
  const method = b.method === 'card' ? 'card' : b.method === 'promptpay' ? 'promptpay' : null;
  if (!method) return fail(c, 400, 'Pick a payment method', 'invalid');
  let last4: string | null = null;
  if (method === 'card') {
    const check = checkCard(b.card);
    if (!check.ok) return fail(c, 402, check.error, check.code);
    last4 = check.last4;
  }
  const now = Date.now();
  const r = await db.prepare("UPDATE bill_parts SET status = 'paid', method = ?, paid_at = ?, card_last4 = ? WHERE id = ? AND status = 'pending'")
    .bind(method, now, last4, p.part.id).run();
  if (!r.meta.changes) return c.json({ ok: true, alreadyPaid: true });
  const left = await db.prepare("SELECT COUNT(*) AS n FROM bill_parts WHERE bill_id = ? AND status = 'pending'").bind(p.bill.id).first<{ n: number }>();
  const billPaid = !left?.n;
  if (billPaid) {
    await db.batch([
      db.prepare("UPDATE bills SET status = 'paid', paid_at = ? WHERE id = ?").bind(now, p.bill.id),
      db.prepare("UPDATE sessions SET status = 'paid', paid_at = ? WHERE id = ? AND status = 'open'").bind(now, p.session.id),
      db.prepare('UPDATE coupons SET used = 1 WHERE id = ?').bind(p.bill.coupon_id),
      db.prepare("UPDATE waiter_calls SET status = 'resolved', resolved_at = ? WHERE session_id = ? AND reason = 'bill' AND status != 'resolved'").bind(now, p.session.id),
    ]);
  }
  notify(c, ['staff', 'admin', `table:${p.session.tableId}`], billPaid ? 'bill.paid' : 'part.paid', { tableId: p.session.tableId });
  return c.json({ ok: true, billPaid });
});

app.post('/sessions/:sid/review', async (c) => {
  const db = c.env.DB;
  const session = await getSession(db, c.req.param('sid'));
  if (!session) return fail(c, 404, 'Session not found', 'no_session');
  const b = await body(c);
  const rating = Number(b.rating);
  if (!(Number.isInteger(rating) && rating >= 1 && rating <= 5)) return fail(c, 400, 'Pick 1 to 5 stars', 'invalid');
  const comment = typeof b.comment === 'string' ? b.comment.trim().slice(0, 500) : '';
  await db.prepare(`INSERT INTO reviews (id, session_id, table_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(session_id) DO UPDATE SET rating = excluded.rating, comment = excluded.comment, created_at = excluded.created_at`)
    .bind(uid('r'), session.id, session.tableId, rating, comment, Date.now()).run();
  notify(c, ['admin'], 'review.created');
  return c.json({ ok: true });
});

// ── realtime ───────────────────────────────────────────────────────────────
app.get('/live', (c) => {
  if (c.req.header('Upgrade') !== 'websocket') return fail(c, 400, 'Expected a WebSocket upgrade', 'invalid');
  return c.env.HUB.get(c.env.HUB.idFromName('baan-saffron')).fetch(c.req.raw);
});

// ── kitchen ────────────────────────────────────────────────────────────────
const kitchen = new Hono<AppEnv>();
kitchen.use('*', requireRole('kitchen', 'staff'));
kitchen.get('/orders', async (c) => c.json({ orders: await getKitchenOrders(c.env.DB), now: Date.now() }));

const ITEM_STATES = ['received', 'preparing', 'ready'];
kitchen.patch('/orders/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const order = await db.prepare('SELECT id, table_id, status FROM orders WHERE id = ?').bind(id).first<Record<string, string>>();
  if (!order) return fail(c, 404, 'Order not found', 'no_order');
  const b = await body(c);
  if (typeof b.rush === 'boolean') await db.prepare('UPDATE orders SET rush = ? WHERE id = ?').bind(b.rush ? 1 : 0, id).run();
  if (b.status !== undefined) {
    if (!ITEM_STATES.includes(b.status)) return fail(c, 400, 'Invalid status', 'invalid');
    if (order.status === 'served' || order.status === 'cancelled') return fail(c, 409, 'Order is already closed', 'closed');
    await db.prepare("UPDATE order_items SET status = ? WHERE order_id = ? AND status NOT IN ('served','cancelled')").bind(b.status, id).run();
    await syncOrderStatus(db, id, Date.now());
  }
  notify(c, ['kitchen', 'staff', 'admin', `table:${order.table_id}`], 'order.updated', { tableId: order.table_id, orderId: id });
  return c.json({ ok: true });
});

kitchen.patch('/items/:id', async (c) => {
  const db = c.env.DB;
  const item = await db.prepare('SELECT oi.order_id, o.table_id, o.status FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.id = ?')
    .bind(c.req.param('id')).first<Record<string, string>>();
  if (!item) return fail(c, 404, 'Item not found', 'no_item');
  const { status } = await body(c);
  if (!ITEM_STATES.includes(status)) return fail(c, 400, 'Invalid status', 'invalid');
  if (item.status === 'served' || item.status === 'cancelled') return fail(c, 409, 'Order is already closed', 'closed');
  await db.prepare('UPDATE order_items SET status = ? WHERE id = ?').bind(status, c.req.param('id')).run();
  await syncOrderStatus(db, item.order_id, Date.now());
  notify(c, ['kitchen', 'staff', 'admin', `table:${item.table_id}`], 'order.updated', { tableId: item.table_id, orderId: item.order_id });
  return c.json({ ok: true });
});
app.route('/kitchen', kitchen);

// ── staff ──────────────────────────────────────────────────────────────────
const staff = new Hono<AppEnv>();
staff.use('*', requireRole('staff'));
staff.get('/floor', async (c) => c.json(await getFloor(c.env.DB)));

staff.patch('/calls/:id', async (c) => {
  const db = c.env.DB;
  const { status } = await body(c);
  if (status !== 'ack' && status !== 'resolved') return fail(c, 400, 'Invalid status', 'invalid');
  const now = Date.now();
  const call = await db.prepare('SELECT table_id FROM waiter_calls WHERE id = ?').bind(c.req.param('id')).first<{ table_id: string }>();
  if (!call) return fail(c, 404, 'Call not found', 'no_call');
  await db.prepare(`UPDATE waiter_calls SET status = ?, ack_at = COALESCE(ack_at, ?), resolved_at = CASE WHEN ? = 'resolved' THEN ? ELSE NULL END WHERE id = ?`)
    .bind(status, now, status, now, c.req.param('id')).run();
  notify(c, ['staff', `table:${call.table_id}`], 'call.updated', { tableId: call.table_id });
  return c.json({ ok: true });
});

staff.post('/orders/:id/serve', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const order = await db.prepare('SELECT table_id, status FROM orders WHERE id = ?').bind(id).first<Record<string, string>>();
  if (!order) return fail(c, 404, 'Order not found', 'no_order');
  if (order.status === 'cancelled') return fail(c, 409, 'Order was cancelled', 'closed');
  const now = Date.now();
  await db.batch([
    db.prepare("UPDATE order_items SET status = 'served' WHERE order_id = ? AND status != 'cancelled'").bind(id),
    db.prepare("UPDATE orders SET status = 'served', served_at = ?, ready_at = COALESCE(ready_at, ?), started_at = COALESCE(started_at, ?) WHERE id = ?").bind(now, now, now, id),
  ]);
  notify(c, ['kitchen', 'staff', 'admin', `table:${order.table_id}`], 'order.served', { tableId: order.table_id, orderId: id });
  return c.json({ ok: true });
});

staff.post('/tables/:tid/reset', async (c) => {
  const db = c.env.DB;
  const tableId = c.req.param('tid').toUpperCase();
  const s = await getLiveSession(db, tableId);
  if (!s) return c.json({ ok: true, alreadyEmpty: true });
  const now = Date.now();
  await db.batch([
    db.prepare("UPDATE order_items SET status = 'cancelled' WHERE status NOT IN ('served','cancelled') AND order_id IN (SELECT id FROM orders WHERE session_id = ?)").bind(s.id),
    db.prepare("UPDATE orders SET status = 'cancelled' WHERE session_id = ? AND status NOT IN ('served','cancelled')").bind(s.id),
    db.prepare("UPDATE waiter_calls SET status = 'resolved', resolved_at = ? WHERE session_id = ? AND status != 'resolved'").bind(now, s.id),
    db.prepare("UPDATE bills SET status = 'void' WHERE session_id = ? AND status = 'open'").bind(s.id),
    db.prepare("UPDATE sessions SET status = 'closed', closed_at = ? WHERE id = ?").bind(now, s.id),
  ]);
  notify(c, ['kitchen', 'staff', 'admin', `table:${tableId}`], 'table.reset', { tableId });
  return c.json({ ok: true });
});
app.route('/staff', staff);

// ── admin ──────────────────────────────────────────────────────────────────
const admin = new Hono<AppEnv>();
admin.use('*', requireRole());
admin.get('/stats', async (c) => c.json(await getStats(c.env.DB, c.req.query('range') === '7d' ? '7d' : 'today', Date.now())));
admin.get('/menu', async (c) => c.json(await getMenu(c.env.DB, true)));

function menuPatch(b: Record<string, any>): { sets: string[]; binds: unknown[]; error?: string } {
  const sets: string[] = [];
  const binds: unknown[] = [];
  const str = (v: unknown, max: number) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
  const set = (col: string, v: unknown) => { sets.push(`${col} = ?`); binds.push(v); };
  if ('available' in b) set('available', b.available ? 1 : 0);
  if ('hidden' in b) set('hidden', b.hidden ? 1 : 0);
  if ('popular' in b) set('popular', b.popular ? 1 : 0);
  if ('veg' in b) set('veg', b.veg ? 1 : 0);
  if ('price' in b) { if (!(Number.isInteger(b.price) && b.price > 0 && b.price <= 10000)) return { sets, binds, error: 'Price must be 1–10,000 THB' }; set('price', b.price); }
  if ('spicy' in b) { if (![0, 1, 2, 3].includes(b.spicy)) return { sets, binds, error: 'Spicy is 0–3' }; set('spicy', b.spicy); }
  if ('prepMin' in b) { if (!(Number.isInteger(b.prepMin) && b.prepMin >= 1 && b.prepMin <= 90)) return { sets, binds, error: 'Prep time is 1–90 min' }; set('prep_min', b.prepMin); }
  if ('emoji' in b) { if (!str(b.emoji, 16)) return { sets, binds, error: 'Pick an emoji' }; set('emoji', b.emoji.trim()); }
  if ('categoryId' in b) set('category_id', b.categoryId || null);
  for (const [k, col, max] of [['name', 'name', 80], ['desc', 'desc', 300]] as const) {
    if (k in b) {
      if (!b[k] || typeof b[k] !== 'object') return { sets, binds, error: `${k} needs en and th` };
      for (const lang of ['en', 'th'] as const) {
        if (k === 'name' ? !str(b[k][lang], max) : typeof b[k][lang] !== 'string' || b[k][lang].length > max) return { sets, binds, error: `${k} (${lang}) is required, max ${max} characters` };
        set(`${col}_${lang}`, b[k][lang].trim());
      }
    }
  }
  return { sets, binds };
}

admin.patch('/menu/:id', async (c) => {
  const db = c.env.DB;
  const { sets, binds, error } = menuPatch(await body(c));
  if (error) return fail(c, 400, error, 'invalid');
  if (!sets.length) return fail(c, 400, 'Nothing to change', 'invalid');
  const r = await db.prepare(`UPDATE menu_items SET ${sets.join(', ')}, updated_at = ? WHERE id = ?`).bind(...binds, Date.now(), c.req.param('id')).run();
  if (!r.meta.changes) return fail(c, 404, 'Item not found', 'no_item');
  notify(c, ALL_CHANNELS, 'menu.updated');
  const row = await db.prepare('SELECT * FROM menu_items WHERE id = ?').bind(c.req.param('id')).first();
  return c.json(toMenuItem(row!));
});

admin.post('/menu', async (c) => {
  const db = c.env.DB;
  const b = await body(c);
  if (!b.name || !b.categoryId || b.price === undefined) return fail(c, 400, 'Name, category and price are required', 'invalid');
  const cat = await db.prepare('SELECT id FROM categories WHERE id = ?').bind(b.categoryId).first();
  if (!cat) return fail(c, 400, 'Unknown category', 'invalid');
  const { error } = menuPatch(b);
  if (error) return fail(c, 400, error, 'invalid');
  const id = `${String(b.name.en).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'item'}-${crypto.randomUUID().slice(0, 4)}`;
  const max = await db.prepare('SELECT COALESCE(MAX(sort), 0) AS s FROM menu_items').first<{ s: number }>();
  await db.prepare(`INSERT INTO menu_items (id, kind, category_id, name_en, name_th, desc_en, desc_th, price, veg, spicy, prep_min, emoji, color, sort, updated_at)
    VALUES (?, 'item', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, b.categoryId, b.name.en.trim(), b.name.th.trim(), b.desc?.en ?? '', b.desc?.th ?? '', b.price, b.veg ? 1 : 0, b.spicy ?? 0, b.prepMin ?? 10,
      b.emoji || '🍽️', /^#[0-9a-f]{6}$/i.test(b.color ?? '') ? b.color : '#E8A33D', (max?.s ?? 0) + 1, Date.now()).run();
  notify(c, ALL_CHANNELS, 'menu.updated');
  const row = await db.prepare('SELECT * FROM menu_items WHERE id = ?').bind(id).first();
  return c.json(toMenuItem(row!), 201);
});

admin.post('/reset', async (c) => {
  const n = await reseed(c.env.DB);
  notify(c, ALL_CHANNELS, 'demo.reset');
  return c.json({ ok: true, statements: n });
});
app.route('/admin', admin);

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil((async () => {
      await reseed(env.DB);
      const hub = env.HUB.get(env.HUB.idFromName('baan-saffron'));
      await hub.broadcast(ALL_CHANNELS, { type: 'demo.reset', at: Date.now() });
    })());
  },
} satisfies ExportedHandler<Env>;

