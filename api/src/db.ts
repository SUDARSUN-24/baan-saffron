import type {
  Bill, BillPart, Coupon, FloorTable, FloorView, KitchenOrder, MenuItem, Order, OrderItem, Review, Session, SessionView,
  StatsView, TableStatus, WaiterCall, Category, PayMethod,
} from '../../shared/types';
import { bkkDateLabel, bkkDayStart, bkkHour, LARGE_ORDER_QTY } from '../../shared/config';

type Row = Record<string, any>;
const j = <T>(s: string | null | undefined, fallback: T): T => {
  try { return s ? (JSON.parse(s) as T) : fallback; } catch { return fallback; }
};

export const toCategory = (r: Row): Category => ({ id: r.id, name: { en: r.name_en, th: r.name_th }, emoji: r.emoji, sort: r.sort });

export const toMenuItem = (r: Row): MenuItem => ({
  id: r.id, kind: r.kind, categoryId: r.category_id, name: { en: r.name_en, th: r.name_th }, desc: { en: r.desc_en, th: r.desc_th },
  price: r.price, compareAt: r.compare_at ?? undefined, veg: !!r.veg, spicy: r.spicy, prepMin: r.prep_min, emoji: r.emoji, color: r.color,
  options: j(r.options_json, []), comboItems: j(r.combo_items_json, []), available: !!r.available, hidden: !!r.hidden,
  popular: !!r.popular, sort: r.sort,
});

export const toSession = (r: Row): Session => ({
  id: r.id, tableId: r.table_id, status: r.status, startedAt: r.started_at, paidAt: r.paid_at, closedAt: r.closed_at,
  points: r.points, spun: !!r.spun,
});

export const toOrderItem = (r: Row): OrderItem => ({
  id: r.id, orderId: r.order_id, itemId: r.item_id, categoryId: r.category_id, name: { en: r.name_en, th: r.name_th }, qty: r.qty,
  unitPrice: r.unit_price, lineTotal: r.line_total, options: j(r.options_json, []), combo: j(r.combo_json, []), note: r.note, status: r.status,
});

export const toOrder = (r: Row, items: OrderItem[]): Order => ({
  id: r.id, number: r.number, sessionId: r.session_id, tableId: r.table_id, status: r.status, rush: !!r.rush, note: r.note,
  subtotal: r.subtotal, createdAt: r.created_at, startedAt: r.started_at, readyAt: r.ready_at, servedAt: r.served_at,
  items: items.filter((i) => i.orderId === r.id),
});

export const toCall = (r: Row): WaiterCall => ({
  id: r.id, sessionId: r.session_id, tableId: r.table_id, reason: r.reason, status: r.status, createdAt: r.created_at,
  ackAt: r.ack_at, resolvedAt: r.resolved_at,
});

export const toCoupon = (r: Row): Coupon => ({
  id: r.id, sessionId: r.session_id, source: r.source, kind: r.kind, value: r.value, label: { en: r.label_en, th: r.label_th }, used: !!r.used,
});

export const toPart = (r: Row): BillPart => ({
  id: r.id, billId: r.bill_id, idx: r.idx, label: r.label, amount: r.amount, units: j(r.units_json, []), method: r.method,
  status: r.status, paidAt: r.paid_at, cardLast4: r.card_last4,
});

export const toBill = (r: Row, parts: BillPart[]): Bill => ({
  id: r.id, sessionId: r.session_id, receiptNo: r.receipt_no, subtotal: r.subtotal, discount: r.discount, couponId: r.coupon_id,
  tipPct: r.tip_pct, tip: r.tip, total: r.total, splitMode: r.split_mode, status: r.status, createdAt: r.created_at, paidAt: r.paid_at,
  parts: parts.filter((p) => p.billId === r.id).sort((a, b) => a.idx - b.idx),
});

export const toReview = (r: Row): Review => ({ id: r.id, sessionId: r.session_id, tableId: r.table_id, rating: r.rating, comment: r.comment, createdAt: r.created_at });

const all = async (db: D1Database, sql: string, ...binds: unknown[]) => (await db.prepare(sql).bind(...binds).all<Row>()).results;

export async function getMenu(db: D1Database, includeHidden = false) {
  const [cats, items] = await db.batch<Row>([
    db.prepare('SELECT * FROM categories ORDER BY sort'),
    db.prepare(`SELECT * FROM menu_items ${includeHidden ? '' : 'WHERE hidden = 0'} ORDER BY sort`),
  ]);
  return { categories: cats.results.map(toCategory), items: items.results.map(toMenuItem) };
}

export async function getItemsByIds(db: D1Database, ids: string[]): Promise<MenuItem[]> {
  if (!ids.length) return [];
  const rows = await all(db, `SELECT * FROM menu_items WHERE id IN (${ids.map(() => '?').join(',')})`, ...ids);
  return rows.map(toMenuItem);
}

/** Load orders (with items) for a WHERE clause on the orders table. */
export async function loadOrders(db: D1Database, where: string, ...binds: unknown[]): Promise<Order[]> {
  const [o, i] = await db.batch<Row>([
    db.prepare(`SELECT * FROM orders WHERE ${where} ORDER BY created_at`).bind(...binds),
    db.prepare(`SELECT * FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE ${where})`).bind(...binds),
  ]);
  const items = i.results.map(toOrderItem);
  return o.results.map((r) => toOrder(r, items));
}

export async function getSession(db: D1Database, id: string): Promise<Session | null> {
  const r = await db.prepare('SELECT * FROM sessions WHERE id = ?').bind(id).first<Row>();
  return r ? toSession(r) : null;
}

export async function getLiveSession(db: D1Database, tableId: string): Promise<Session | null> {
  const r = await db.prepare("SELECT * FROM sessions WHERE table_id = ? AND status IN ('open','paid')").bind(tableId).first<Row>();
  return r ? toSession(r) : null;
}

export async function getOpenBill(db: D1Database, sessionId: string): Promise<Bill | null> {
  const r = await db.prepare("SELECT * FROM bills WHERE session_id = ? AND status IN ('open','paid') ORDER BY created_at DESC LIMIT 1").bind(sessionId).first<Row>();
  if (!r) return null;
  const parts = (await all(db, 'SELECT * FROM bill_parts WHERE bill_id = ?', r.id)).map(toPart);
  return toBill(r, parts);
}

export async function getSessionView(db: D1Database, id: string): Promise<SessionView | null> {
  const session = await getSession(db, id);
  if (!session) return null;
  const [orders, callsRes, couponsRes, bill, reviewRow] = await Promise.all([
    loadOrders(db, "session_id = ? AND status != 'cancelled'", id),
    all(db, "SELECT * FROM waiter_calls WHERE session_id = ? AND status != 'resolved' ORDER BY created_at", id),
    all(db, 'SELECT * FROM coupons WHERE session_id = ? ORDER BY created_at', id),
    getOpenBill(db, id),
    db.prepare('SELECT * FROM reviews WHERE session_id = ?').bind(id).first<Row>(),
  ]);
  return {
    session, orders, calls: callsRes.map(toCall), coupons: couponsRes.map(toCoupon), bill,
    review: reviewRow ? toReview(reviewRow) : null,
  };
}

export async function getKitchenOrders(db: D1Database): Promise<KitchenOrder[]> {
  const orders = await loadOrders(db, "status IN ('received','preparing','ready')");
  if (!orders.length) return [];
  const sessionIds = [...new Set(orders.map((o) => o.sessionId))];
  const vipRows = await all(db, `SELECT DISTINCT session_id FROM coupons WHERE session_id IN (${sessionIds.map(() => '?').join(',')})`, ...sessionIds);
  const vip = new Set(vipRows.map((r) => r.session_id));
  return orders.map((o) => ({
    ...o,
    large: o.items.reduce((s, i) => s + i.qty * Math.max(1, i.combo.length), 0) >= LARGE_ORDER_QTY,
    vip: vip.has(o.sessionId),
  }));
}

export async function getFloor(db: D1Database): Promise<FloorView> {
  const [tables, sessions, orderAgg, calls, bills] = await db.batch<Row>([
    db.prepare('SELECT * FROM tables ORDER BY sort'),
    db.prepare("SELECT * FROM sessions WHERE status IN ('open','paid')"),
    db.prepare(`SELECT session_id, COUNT(*) AS n, SUM(CASE WHEN status IN ('received','preparing','ready') THEN 1 ELSE 0 END) AS active, SUM(subtotal) AS total
      FROM orders WHERE status != 'cancelled' AND session_id IN (SELECT id FROM sessions WHERE status IN ('open','paid')) GROUP BY session_id`),
    db.prepare("SELECT * FROM waiter_calls WHERE status != 'resolved' ORDER BY created_at"),
    db.prepare("SELECT session_id FROM bills WHERE status = 'open' AND session_id IN (SELECT id FROM sessions WHERE status = 'open')"),
  ]);
  const callList = calls.results.map(toCall);
  const billOpen = new Set(bills.results.map((r) => r.session_id));
  const out: FloorTable[] = tables.results.map((t) => {
    const s = sessions.results.find((x) => x.table_id === t.id);
    const agg = s ? orderAgg.results.find((a) => a.session_id === s.id) : undefined;
    const tableCalls = callList.filter((c) => c.tableId === t.id);
    let status: TableStatus = 'empty';
    if (s) {
      if (s.status === 'paid') status = 'paid';
      else if (billOpen.has(s.id) || tableCalls.some((c) => c.reason === 'bill')) status = 'needs_bill';
      else if (!agg || !agg.n) status = 'ordering';
      else if (agg.active > 0) status = 'waiting';
      else status = 'eating';
    }
    return {
      id: t.id, seats: t.seats, zone: t.zone, status, sessionId: s?.id ?? null, since: s?.started_at ?? null,
      activeOrders: agg?.active ?? 0, openCalls: tableCalls.filter((c) => c.status === 'open').length, total: agg?.total ?? 0,
    };
  });
  const ready = await loadOrders(db, "status = 'ready'");
  return { tables: out, calls: callList, ready };
}

export async function getStats(db: D1Database, range: 'today' | '7d', now: number): Promise<StatsView> {
  const today = bkkDayStart(now);
  const from = range === 'today' ? today : today - 6 * 86_400_000;
  const weekFrom = today - 6 * 86_400_000;
  const [billAgg, orderAgg, prep, top, methods, billsForCharts, reviewAgg, latest, live] = await db.batch<Row>([
    db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(total - tip),0) AS sales, COALESCE(SUM(tip),0) AS tips, COALESCE(SUM(discount),0) AS discounts FROM bills WHERE status = 'paid' AND paid_at >= ?").bind(from),
    db.prepare("SELECT COUNT(*) AS n FROM orders WHERE status != 'cancelled' AND created_at >= ?").bind(from),
    db.prepare('SELECT AVG(ready_at - created_at) AS ms FROM orders WHERE ready_at IS NOT NULL AND created_at >= ?').bind(from),
    db.prepare(`SELECT oi.item_id, oi.name_en, oi.name_th, SUM(oi.qty) AS qty, SUM(oi.line_total) AS revenue FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE o.status != 'cancelled' AND o.created_at >= ? GROUP BY oi.item_id ORDER BY qty DESC, revenue DESC LIMIT 6`).bind(from),
    db.prepare("SELECT method, COUNT(*) AS n, SUM(amount) AS amount FROM bill_parts WHERE status = 'paid' AND paid_at >= ? GROUP BY method").bind(from),
    db.prepare("SELECT paid_at, total - tip AS sales FROM bills WHERE status = 'paid' AND paid_at >= ?").bind(weekFrom),
    db.prepare('SELECT AVG(rating) AS avg, COUNT(*) AS n FROM reviews WHERE created_at >= ?').bind(from),
    db.prepare('SELECT * FROM reviews ORDER BY created_at DESC LIMIT 5'),
    db.prepare(`SELECT (SELECT COUNT(*) FROM sessions WHERE status IN ('open','paid')) AS tables,
      (SELECT COUNT(*) FROM orders WHERE status IN ('received','preparing','ready')) AS orders,
      (SELECT COUNT(*) FROM waiter_calls WHERE status = 'open') AS calls`),
  ]);
  const b = billAgg.results[0];
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, sales: 0 }));
  const daily = Array.from({ length: 7 }, (_, i) => ({ day: bkkDateLabel(weekFrom + i * 86_400_000), sales: 0 }));
  for (const r of billsForCharts.results) {
    const dayIdx = Math.floor((bkkDayStart(r.paid_at) - weekFrom) / 86_400_000);
    if (daily[dayIdx]) daily[dayIdx].sales += r.sales;
    if (range === 'today' ? r.paid_at >= today : true) hourly[bkkHour(r.paid_at)].sales += r.sales;
  }
  const l = live.results[0];
  return {
    range,
    sales: b.sales, bills: b.n, orders: orderAgg.results[0].n,
    avgOrderValue: b.n ? Math.round(b.sales / b.n) : 0,
    avgPrepMin: prep.results[0].ms == null ? null : Math.round((prep.results[0].ms / 60000) * 10) / 10,
    tips: b.tips, discounts: b.discounts,
    topItems: top.results.map((r) => ({ itemId: r.item_id, name: { en: r.name_en, th: r.name_th }, qty: r.qty, revenue: r.revenue })),
    methods: methods.results.map((r) => ({ method: r.method as PayMethod, count: r.n, amount: r.amount })),
    hourly, daily,
    rating: { avg: reviewAgg.results[0].avg == null ? null : Math.round(reviewAgg.results[0].avg * 10) / 10, count: reviewAgg.results[0].n, latest: latest.results.map(toReview) },
    live: { openTables: l.tables, activeOrders: l.orders, openCalls: l.calls },
  };
}

/** Recompute an order's status from its items (all ready → ready, any started → preparing). */
export async function syncOrderStatus(db: D1Database, orderId: string, now: number): Promise<string | null> {
  const items = await all(db, "SELECT status FROM order_items WHERE order_id = ? AND status != 'cancelled'", orderId);
  if (!items.length) return null;
  const st = items.map((i) => i.status as string);
  let status = 'received';
  if (st.every((s) => s === 'served')) status = 'served';
  else if (st.every((s) => s === 'ready' || s === 'served')) status = 'ready';
  else if (st.some((s) => s !== 'received')) status = 'preparing';
  await db.prepare(`UPDATE orders SET status = ?,
      started_at = CASE WHEN ? != 'received' THEN COALESCE(started_at, ?) ELSE started_at END,
      ready_at = CASE WHEN ? IN ('ready','served') THEN COALESCE(ready_at, ?) ELSE NULL END
    WHERE id = ?`).bind(status, status, now, status, now, orderId).run();
  return status;
}
