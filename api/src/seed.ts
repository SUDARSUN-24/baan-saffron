import { CATEGORIES, MENU, TABLES } from './menu-data';
import { BAHT_PER_POINT, bkkDateLabel, bkkDayStart, SPIN_PRIZES } from '../../shared/config';
import { couponDiscount, defaultSelection, pointsFor, resolveOptions, splitEqual, unitPrice } from '../../shared/pricing';
import type { MenuItem, OptionSelection } from '../../shared/types';

const MIN = 60_000;
const HOUR = 60 * MIN;

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const q = (v: unknown): string => {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(Math.round(v)) : 'NULL';
  if (typeof v === 'boolean') return v ? '1' : '0';
  return `'${String(v).replace(/'/g, "''")}'`;
};

function inserts(table: string, cols: string[], rows: unknown[][], chunk = 80): string[] {
  const out: string[] = [];
  for (let i = 0; i < rows.length; i += chunk) {
    const values = rows.slice(i, i + chunk).map((r) => `(${r.map(q).join(',')})`).join(',');
    out.push(`INSERT INTO ${table} (${cols.join(',')}) VALUES ${values}`);
  }
  return out;
}

const REVIEW_LINES = [
  ['The massaman fell apart with a spoon. Coming back!', 5], ['Best khao soi I have had outside Chiang Mai.', 5],
  ['Ordering from the table QR was so easy.', 5], ['Lovely staff, food came fast.', 4], ['Great curries, a bit loud on Friday night.', 4],
  ['ต้มยำกุ้งน้ำข้นอร่อยมาก รสจัดจ้าน', 5], ['บรรยากาศดี สั่งอาหารผ่านมือถือสะดวก', 5], ['ชาเย็นหอมมาก หวานกำลังดี', 4],
  ['Som tam was good but I asked for Thai hot and it was mild.', 3], ['Waited a while for dessert.', 3], ['แกงเขียวหวานถูกปากมาก', 4],
] as const;

export function buildSeed(now: number): string[] {
  const rand = rng(Math.floor(now / 86_400_000));
  const pick = <T>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  const byId = new Map(MENU.map((m) => [m.id, m]));
  let idn = 0;
  const id = (p: string) => `${p}_${(now % 1e8).toString(36)}${(idn++).toString(36).padStart(4, '0')}`;
  let orderNo = 1000;

  const sessions: unknown[][] = [], orders: unknown[][] = [], items: unknown[][] = [], coupons: unknown[][] = [];
  const bills: unknown[][] = [], parts: unknown[][] = [], reviews: unknown[][] = [], calls: unknown[][] = [];

  const weighted = MENU.flatMap((m) => Array(m.popular ? 3 : m.kind === 'combo' ? 1 : 2).fill(m) as MenuItem[]);

  type Line = { id: string; categoryId: string | null; qty: number; unitPrice: number; lineTotal: number; status: 'served' };
  function makeOrder(sessionId: string, tableId: string, createdAt: number, status: string, opts: { lines?: number; rush?: boolean; itemStatus?: (i: number) => string; ready?: number | null; served?: number | null } = {}) {
    const oid = id('o');
    const nLines = opts.lines ?? between(2, 5);
    const chosen = new Map<string, MenuItem>();
    while (chosen.size < nLines) { const m = pick(weighted); chosen.set(m.id, m); }
    const lines: Line[] = [];
    let i = 0;
    let maxPrep = 0;
    for (const m of chosen.values()) {
      const sel: OptionSelection = defaultSelection(m);
      const spice = m.options.find((g) => g.id === 'spice');
      if (spice) sel.spice = [pick(spice.choices).id];
      const add = m.options.find((g) => g.id === 'add');
      if (add && rand() < 0.3) sel.add = [pick(add.choices).id];
      const size = m.options.find((g) => g.id === 'size');
      if (size && rand() < 0.25) sel.size = [size.choices[1].id];
      const options = resolveOptions(m, sel);
      const unit = unitPrice(m, options);
      const qty = rand() < 0.8 ? 1 : 2;
      const lid = id('oi');
      const combo = m.comboItems.map((c) => byId.get(c)!.name);
      maxPrep = Math.max(maxPrep, m.prepMin);
      items.push([lid, oid, m.id, m.categoryId, m.name.en, m.name.th, qty, unit, unit * qty, JSON.stringify(options), JSON.stringify(combo), null, opts.itemStatus ? opts.itemStatus(i) : status]);
      lines.push({ id: lid, categoryId: m.categoryId, qty, unitPrice: unit, lineTotal: unit * qty, status: 'served' });
      i++;
    }
    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    const readyAt = opts.ready !== undefined ? opts.ready : createdAt + (maxPrep + between(-2, 7)) * MIN;
    const servedAt = opts.served !== undefined ? opts.served : readyAt && readyAt + between(1, 4) * MIN;
    const startedAt = status === 'received' ? null : createdAt + between(1, 3) * MIN;
    orders.push([oid, ++orderNo, sessionId, tableId, status, opts.rush ? 1 : 0, null, subtotal, createdAt, startedAt, readyAt, servedAt]);
    return { lines, servedAt: servedAt ?? createdAt, subtotal };
  }

  function makeCoupon(sessionId: string, at: number, used: boolean) {
    const prize = pick(SPIN_PRIZES.filter((p) => p.kind !== 'points'));
    const cid = id('c');
    coupons.push([cid, sessionId, 'spin', prize.kind, prize.value, prize.label.en, prize.label.th, used ? 1 : 0, at]);
    return { id: cid, kind: prize.kind as 'percent', value: prize.value };
  }

  let receiptSeq = 0;
  function payBill(sessionId: string, lines: Line[], coupon: { id: string; kind: 'percent'; value: number } | null, paidAt: number) {
    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    const discount = couponDiscount(coupon, lines);
    const tipPct = pick([0, 0, 5, 5, 10, 10, 0]);
    const tip = Math.round(((subtotal - discount) * tipPct) / 100);
    const total = subtotal - discount + tip;
    const bid = id('b');
    const split = rand() < 0.25 ? between(2, 4) : 1;
    bills.push([bid, sessionId, `BS-${bkkDateLabel(paidAt).replace(/-/g, '')}-${String(++receiptSeq).padStart(4, '0')}`, subtotal, discount, coupon?.id ?? null, tipPct, tip, total, split > 1 ? 'equal' : 'none', 'paid', paidAt - 3 * MIN, paidAt]);
    splitEqual(total, split).forEach((amount, idx) => {
      const method = rand() < 0.62 ? 'promptpay' : 'card';
      parts.push([id('bp'), bid, idx, split > 1 ? `Person ${idx + 1}` : 'Full bill', amount, '[]', method, 'paid', paidAt - (split - idx) * 20_000, method === 'card' ? '4242' : null]);
    });
  }

  // ── History: last 6 days + today up to ~40 min ago
  const today = bkkDayStart(now);
  for (let d = -6; d <= 0; d++) {
    const dayStart = today + d * 86_400_000;
    let from = dayStart + 11 * HOUR;
    let to = dayStart + 21.5 * HOUR;
    if (d === 0) {
      to = Math.min(to, now - 150 * MIN);
      if (to - from < 2 * HOUR) { from = Math.max(dayStart, now - 9 * HOUR); to = now - 150 * MIN; }
    }
    if (to <= from) continue;
    const weekday = new Date(dayStart + 7 * HOUR).getUTCDay();
    const base = weekday === 5 || weekday === 6 ? 26 : 18;
    const count = Math.max(4, Math.round((base + between(-3, 4)) * Math.min(1, (to - from) / (10.5 * HOUR))));
    for (let n = 0; n < count; n++) {
      const start = from + Math.floor(rand() * (to - from));
      const sid = id('s');
      const table = pick(TABLES).id;
      const first = makeOrder(sid, table, start + between(3, 8) * MIN, 'served', { itemStatus: () => 'served' });
      let lines = first.lines;
      let lastServed = first.servedAt;
      if (rand() < 0.35) {
        const second = makeOrder(sid, table, first.servedAt + between(10, 25) * MIN, 'served', { lines: between(1, 2), itemStatus: () => 'served' });
        lines = lines.concat(second.lines);
        lastServed = second.servedAt;
      }
      const coupon = rand() < 0.28 ? makeCoupon(sid, start + 15 * MIN, true) : null;
      const paidAt = Math.min(lastServed + between(25, 50) * MIN, d === 0 ? now - 5 * MIN : Infinity);
      payBill(sid, lines, coupon, paidAt);
      const points = pointsFor(lines.reduce((s, l) => s + l.lineTotal, 0), BAHT_PER_POINT);
      sessions.push([sid, table, 'closed', start, paidAt, paidAt + between(5, 15) * MIN, points, coupon ? 1 : 0]);
      if (rand() < 0.35) {
        const [comment, rating] = pick(REVIEW_LINES);
        reviews.push([id('r'), sid, table, rating, comment, paidAt + between(2, 30) * MIN]);
      }
    }
  }

  // ── Live floor right now: one table in every state, kitchen tickets at green / yellow / red
  const live = (table: string, startedAgo: number, status: 'open' | 'paid' = 'open') => {
    const sid = id('s');
    sessions.push([sid, table, status, now - startedAgo * MIN, status === 'paid' ? now - 4 * MIN : null, null, 0, 0]);
    return sid;
  };
  const t2 = live('T2', 16);
  makeOrder(t2, 'T2', now - 12 * MIN, 'preparing', { lines: 3, itemStatus: (i) => (i === 0 ? 'ready' : 'preparing'), ready: null, served: null });
  const t6 = live('T6', 24);
  makeOrder(t6, 'T6', now - 17 * MIN, 'preparing', { lines: 5, rush: true, itemStatus: (i) => (i < 2 ? 'preparing' : 'received'), ready: null, served: null });
  makeCoupon(t6, now - 20 * MIN, false);
  const t4 = live('T4', 7);
  makeOrder(t4, 'T4', now - 3 * MIN, 'received', { lines: 2, itemStatus: () => 'received', ready: null, served: null });
  const t8 = live('T8', 22);
  makeOrder(t8, 'T8', now - 11 * MIN, 'ready', { lines: 2, itemStatus: () => 'ready', ready: now - MIN, served: null });
  const t5 = live('T5', 45);
  makeOrder(t5, 'T5', now - 38 * MIN, 'served', { lines: 4, itemStatus: () => 'served', ready: now - 22 * MIN, served: now - 20 * MIN });
  calls.push([id('w'), t5, 'T5', 'water', 'open', now - 2 * MIN, null, null]);
  live('T7', 2);
  const t9 = live('T9', 70);
  makeOrder(t9, 'T9', now - 62 * MIN, 'served', { lines: 5, itemStatus: () => 'served', ready: now - 45 * MIN, served: now - 43 * MIN });
  calls.push([id('w'), t9, 'T9', 'bill', 'open', now - MIN, null, null]);
  const t10 = live('T10', 80, 'paid');
  const o10 = makeOrder(t10, 'T10', now - 75 * MIN, 'served', { lines: 4, itemStatus: () => 'served', ready: now - 58 * MIN, served: now - 56 * MIN });
  payBill(t10, o10.lines, null, now - 4 * MIN);

  return [
    'DELETE FROM bill_parts', 'DELETE FROM bills', 'DELETE FROM order_items', 'DELETE FROM orders', 'DELETE FROM waiter_calls',
    'DELETE FROM coupons', 'DELETE FROM reviews', 'DELETE FROM sessions', 'DELETE FROM menu_items', 'DELETE FROM categories',
    'DELETE FROM tables', 'DELETE FROM meta',
    ...inserts('categories', ['id', 'name_en', 'name_th', 'emoji', 'sort'], CATEGORIES.map((c) => [c.id, c.name.en, c.name.th, c.emoji, c.sort])),
    ...inserts('menu_items', ['id', 'kind', 'category_id', 'name_en', 'name_th', 'desc_en', 'desc_th', 'price', 'compare_at', 'veg', 'spicy', 'prep_min', 'emoji', 'color', 'options_json', 'combo_items_json', 'available', 'hidden', 'popular', 'sort', 'updated_at'],
      MENU.map((m) => [m.id, m.kind, m.categoryId, m.name.en, m.name.th, m.desc.en, m.desc.th, m.price, m.compareAt ?? null, m.veg, m.spicy, m.prepMin, m.emoji, m.color, JSON.stringify(m.options), JSON.stringify(m.comboItems), 1, 0, m.popular, m.sort, now])),
    ...inserts('tables', ['id', 'seats', 'zone', 'sort'], TABLES.map((t, i) => [t.id, t.seats, t.zone, i + 1])),
    ...inserts('sessions', ['id', 'table_id', 'status', 'started_at', 'paid_at', 'closed_at', 'points', 'spun'], sessions),
    ...inserts('orders', ['id', 'number', 'session_id', 'table_id', 'status', 'rush', 'note', 'subtotal', 'created_at', 'started_at', 'ready_at', 'served_at'], orders),
    ...inserts('order_items', ['id', 'order_id', 'item_id', 'category_id', 'name_en', 'name_th', 'qty', 'unit_price', 'line_total', 'options_json', 'combo_json', 'note', 'status'], items, 60),
    ...inserts('coupons', ['id', 'session_id', 'source', 'kind', 'value', 'label_en', 'label_th', 'used', 'created_at'], coupons),
    ...inserts('bills', ['id', 'session_id', 'receipt_no', 'subtotal', 'discount', 'coupon_id', 'tip_pct', 'tip', 'total', 'split_mode', 'status', 'created_at', 'paid_at'], bills),
    ...inserts('bill_parts', ['id', 'bill_id', 'idx', 'label', 'amount', 'units_json', 'method', 'status', 'paid_at', 'card_last4'], parts),
    ...inserts('reviews', ['id', 'session_id', 'table_id', 'rating', 'comment', 'created_at'], reviews),
    ...inserts('waiter_calls', ['id', 'session_id', 'table_id', 'reason', 'status', 'created_at', 'ack_at', 'resolved_at'], calls),
    `INSERT INTO meta (key, value) VALUES ('order_no', '${orderNo}'), ('receipt_seq', '${receiptSeq}'), ('seeded_at', '${now}')`,
  ];
}
