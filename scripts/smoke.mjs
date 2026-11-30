// End-to-end API check. Usage: node scripts/smoke.mjs [apiBase] [tableId]
// Default http://127.0.0.1:8787. Uses a table, then resets it so the demo stays clean.
const API = (process.argv[2] || process.env.API || 'http://127.0.0.1:8787').replace(/\/$/, '');
const TABLE = process.argv[3] || 'T1';
const PIN = { kitchen: '1111', staff: '2222', admin: '9999' };

let passed = 0;
const ok = (cond, msg) => { if (!cond) { console.error(`✗ ${msg}`); process.exit(1); } passed++; console.log(`✓ ${msg}`); };
async function call(method, path, body, pin) {
  const res = await fetch(`${API}/api${path}`, {
    method, headers: { 'content-type': 'application/json', ...(pin ? { 'x-pin': pin } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

const health = await call('GET', '/health');
ok(health.status === 200 && health.data.ok, `health (${API})`);

// Realtime: listen on the kitchen + table channels before ordering.
const events = [];
let ws = null;
if (typeof WebSocket !== 'undefined') {
  ws = new WebSocket(`${API.replace(/^http/, 'ws')}/api/live?channels=kitchen,table:${TABLE}`);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; setTimeout(() => reject(new Error('ws timeout')), 8000); });
  ws.onmessage = (e) => events.push(JSON.parse(e.data));
  ok(true, 'websocket connected');
}

await call('POST', `/staff/tables/${TABLE}/reset`, null, PIN.staff); // start clean
const menu = await call('GET', '/menu');
ok(menu.data.items?.length >= 25 && menu.data.categories.length === 5, `menu: ${menu.data.items.length} items, ${menu.data.categories.length} categories`);
const curry = menu.data.items.find((i) => i.id === 'massaman-lamb');
const drink = menu.data.items.find((i) => i.id === 'thai-tea-chai');

const s = await call('POST', `/tables/${TABLE}/session`);
ok(s.status === 200 && s.data.session.status === 'open', `session opened on ${TABLE}`);
const again = await call('POST', `/tables/${TABLE}/session`);
ok(again.data.session.id === s.data.session.id, 'second phone joins the same session');
const sid = s.data.session.id;

const bad = await call('POST', `/sessions/${sid}/orders`, { lines: [{ itemId: curry.id, qty: 1, options: { spice: ['thai'] } }] });
ok(bad.status === 400, 'missing required option is rejected');

const tampered = await call('POST', `/sessions/${sid}/orders`, { lines: [{ itemId: drink.id, qty: 1, options: { size: ['regular'] }, price: 1 }] });
ok(tampered.status === 201 && tampered.data.order.subtotal === drink.price, 'server prices the order (client price ignored)');

const order = await call('POST', `/sessions/${sid}/orders`, {
  lines: [
    { itemId: curry.id, qty: 1, options: { spice: ['thai'], size: ['large'], add: ['naan'] } },
    { itemId: drink.id, qty: 2, options: { size: ['regular'], add: ['boba'] } },
  ],
});
const expected = curry.price + 60 + 49 + (drink.price + 25) * 2;
ok(order.status === 201 && order.data.order.subtotal === expected, `order #${order.data.order?.number} placed, subtotal ฿${expected}`);
const orderId = order.data.order.id;

const noPin = await call('GET', '/kitchen/orders');
ok(noPin.status === 401, 'kitchen needs a PIN');
const k = await call('GET', '/kitchen/orders', null, PIN.kitchen);
ok(k.data.orders.some((o) => o.id === orderId), 'order is on the kitchen display');

// Sold-out: admin toggles, ordering fails with a clear code, then restore.
await call('PATCH', `/admin/menu/${drink.id}`, { available: false }, PIN.admin);
const soldOut = await call('POST', `/sessions/${sid}/orders`, { lines: [{ itemId: drink.id, qty: 1, options: { size: ['regular'] } }] });
ok(soldOut.status === 409 && soldOut.data.code === 'unavailable', 'sold-out item is refused');
await call('PATCH', `/admin/menu/${drink.id}`, { available: true }, PIN.admin);

const firstItem = order.data.order.items[0].id;
await call('PATCH', `/kitchen/items/${firstItem}`, { status: 'preparing' }, PIN.kitchen);
let view = await call('GET', `/sessions/${sid}`);
ok(view.data.orders.find((o) => o.id === orderId).status === 'preparing', 'item started → order preparing');
await call('PATCH', `/kitchen/orders/${orderId}`, { status: 'ready' }, PIN.kitchen);
await call('PATCH', `/kitchen/orders/${tampered.data.order.id}`, { status: 'ready' }, PIN.kitchen);
const floor = await call('GET', '/staff/floor', null, PIN.staff);
ok(floor.data.ready.some((o) => o.id === orderId), 'ready order shows on the staff screen');
await call('POST', `/staff/orders/${orderId}/serve`, null, PIN.staff);
await call('POST', `/staff/orders/${tampered.data.order.id}/serve`, null, PIN.staff);

const callRes = await call('POST', `/sessions/${sid}/calls`, { reason: 'water' });
ok(callRes.data.ok, 'waiter call sent');

const spin = await call('POST', `/sessions/${sid}/spin`);
ok(spin.status === 200 && spin.data.prize, `spin wheel: ${spin.data.prize?.label.en}`);
const spin2 = await call('POST', `/sessions/${sid}/spin`);
ok(spin2.status === 409, 'only one spin per visit');

view = await call('GET', `/sessions/${sid}`);
const coupon = view.data.coupons.find((c) => !c.used);
const bill = await call('POST', `/sessions/${sid}/bill`, { couponId: coupon?.id, tip: { pct: 10 }, split: { mode: 'equal', people: 2 } });
ok(bill.status === 201 && bill.data.parts.length === 2 && bill.data.parts.reduce((a, p) => a + p.amount, 0) === bill.data.total, `bill ฿${bill.data.total} split 2 ways`);

const decline = await call('POST', `/pay/${bill.data.parts[0].id}`, { method: 'card', card: { number: '4000 0000 0000 0002', exp: '12/30', cvc: '123' } });
ok(decline.status === 402, 'decline test card is declined');
const p1 = await call('POST', `/pay/${bill.data.parts[0].id}`, { method: 'card', card: { number: '4242 4242 4242 4242', exp: '12/30', cvc: '123' } });
ok(p1.data.ok && !p1.data.billPaid, 'person 1 paid by card');
const locked = await call('POST', `/sessions/${sid}/orders`, { lines: [{ itemId: drink.id, qty: 1, options: { size: ['regular'] } }] });
ok(locked.status === 409, 'ordering is locked while the bill is being paid');
const p2 = await call('POST', `/pay/${bill.data.parts[1].id}`, { method: 'promptpay' });
ok(p2.data.billPaid, 'person 2 paid by PromptPay → bill paid');
view = await call('GET', `/sessions/${sid}`);
ok(view.data.session.status === 'paid' && view.data.bill.status === 'paid', 'session is paid, receipt available');

const review = await call('POST', `/sessions/${sid}/review`, { rating: 5, comment: 'Smoke test review' });
ok(review.data.ok, 'review saved');

if (ws) {
  await new Promise((r) => setTimeout(r, 800));
  ok(events.some((e) => e.type === 'order.created'), `realtime events received (${events.length}: ${[...new Set(events.map((e) => e.type))].join(', ')})`);
  ws.close();
}

const reset = await call('POST', `/staff/tables/${TABLE}/reset`, null, PIN.staff);
ok(reset.data.ok, `${TABLE} reset for the next guests`);
console.log(`\nAll ${passed} checks passed.`);
