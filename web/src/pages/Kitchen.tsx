import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, BellOff, Check, ChefHat, CircleDot, ConciergeBell, CornerDownRight, Flame, Hand, Layers, Lock, StickyNote, Undo2, Zap } from 'lucide-react';
import { KITCHEN_LATE_MIN, KITCHEN_WARN_MIN } from '../../../shared/config';
import type { ItemStatus, KitchenOrder } from '../lib/types-extra';
import { endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { useLive } from '../lib/realtime';
import { chimeOrder, unlockSound } from '../lib/sound';
import { clock, cx, elapsed } from '../lib/format';
import { storage } from '../lib/storage';
import { PinGate, usePin } from '../components/PinGate';
import { LangToggle, LiveBadge, Logo, Spinner, useNow, useToast } from '../components/ui';

export default function Kitchen() {
  return <PinGate role="kitchen" dark><KitchenScreen /></PinGate>;
}

type Sort = 'oldest' | 'priority';
type Lane = 'received' | 'preparing' | 'ready';
type KitchenData = { orders: KitchenOrder[]; now: number };

/** Same rule as the API's syncOrderStatus, so a ticket can move the moment it is tapped. */
function rollUp(items: KitchenOrder['items']): ItemStatus {
  const st = items.filter((i) => i.status !== 'cancelled').map((i) => i.status);
  if (!st.length) return 'received';
  if (st.every((s) => s === 'served')) return 'served';
  if (st.every((s) => s === 'ready' || s === 'served')) return 'ready';
  if (st.some((s) => s !== 'received')) return 'preparing';
  return 'received';
}

/** All of one table's open orders, shown as a single card. */
type TableGroup = { tableId: string; lane: Lane; orders: KitchenOrder[] };
const LANE_RANK: Record<Lane, number> = { received: 0, preparing: 1, ready: 2 };

export interface KitchenActions {
  setOrder: (o: KitchenOrder, status: Lane) => void;
  setItem: (o: KitchenOrder, itemId: string, status: Lane) => void;
  toggleRush: (o: KitchenOrder) => void;
  busy: Set<string>;
}

function KitchenScreen() {
  const { t } = useLang();
  const { pin, lock, onAuthError } = usePin();
  const qc = useQueryClient();
  const toast = useToast();
  const now = useNow(1000);
  const [sort, setSort] = useState<Sort>(() => (storage.get('bs-kds-sort') as Sort) || 'oldest');
  const [sound, setSound] = useState(false);
  const q = useQuery({ queryKey: ['kitchen'], queryFn: () => endpoints.kitchen(pin) });
  useEffect(() => { if (q.error) onAuthError(q.error); }, [q.error, onAuthError]);
  const mode = useLive(['kitchen'], () => void qc.invalidateQueries({ queryKey: ['kitchen'] }));

  // Server/client clock skew so timers are right even if this tablet's clock is off
  const skew = q.data ? q.data.now - q.dataUpdatedAt : 0;
  const serverNow = now + skew;

  // Chime when a new order id shows up (works with WebSocket and polling alike)
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!q.data) return;
    const ids = new Set(q.data.orders.map((o) => o.id));
    if (seen.current) {
      const added = [...ids].filter((id) => !seen.current!.has(id));
      if (added.length) {
        if (sound) chimeOrder();
        setFresh(new Set(added));
        const id = setTimeout(() => setFresh(new Set()), 6000);
        seen.current = ids;
        return () => clearTimeout(id);
      }
    }
    seen.current = ids;
  }, [q.data, sound]);

  /**
   * A tap changes the board straight away, then tells the API; if the API says no, the board is put back.
   * While an order's request is in flight its order buttons are locked, so a double tap cannot send two changes.
   */
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const run = async (orderId: string, change: (o: KitchenOrder) => KitchenOrder, call: () => Promise<unknown>) => {
    await qc.cancelQueries({ queryKey: ['kitchen'] });
    const before = qc.getQueryData<KitchenData>(['kitchen']);
    qc.setQueryData<KitchenData>(['kitchen'], (d) => d && { ...d, orders: d.orders.map((o) => (o.id === orderId ? change(o) : o)) });
    setBusy((b) => new Set(b).add(orderId));
    try {
      await call();
    } catch (e) {
      if (before) qc.setQueryData(['kitchen'], before);
      if (!onAuthError(e)) toast(e instanceof Error ? e.message : 'Error', 'error');
    } finally {
      setBusy((b) => { const n = new Set(b); n.delete(orderId); return n; });
      void qc.invalidateQueries({ queryKey: ['kitchen'] });
    }
  };
  const restamp = (o: KitchenOrder, items: KitchenOrder['items']): KitchenOrder => {
    const status = rollUp(items);
    return { ...o, items, status, readyAt: status === 'ready' ? (o.readyAt ?? serverNow) : null };
  };
  const actions: KitchenActions = {
    busy,
    setOrder: (o, status) => void run(o.id, (x) => restamp(x, x.items.map((i) => (i.status === 'served' || i.status === 'cancelled' ? i : { ...i, status }))),
      () => endpoints.kitchenOrder(pin, o.id, { status })),
    setItem: (o, itemId, status) => void run(o.id, (x) => restamp(x, x.items.map((i) => (i.id === itemId ? { ...i, status } : i))),
      () => endpoints.kitchenItem(pin, itemId, status)),
    toggleRush: (o) => void run(o.id, (x) => ({ ...x, rush: !x.rush }), () => endpoints.kitchenOrder(pin, o.id, { rush: !o.rush })),
  };

  const orders = useMemo(() => {
    const list = [...(q.data?.orders ?? [])];
    const prio = (o: KitchenOrder) => (o.rush ? 4 : 0) + (o.vip ? 2 : 0) + (o.large ? 1 : 0);
    list.sort((a, b) => (sort === 'priority' ? prio(b) - prio(a) : 0) || a.createdAt - b.createdAt);
    return list;
  }, [q.data, sort]);
  // One card per table. The card sits in the lane of its least-advanced order, so new dishes are never hidden.
  const groups = useMemo(() => {
    const byTable = new Map<string, TableGroup>();
    for (const o of orders) {
      const lane = (o.status === 'served' || o.status === 'cancelled' ? 'ready' : o.status) as Lane;
      const g = byTable.get(o.tableId);
      if (!g) byTable.set(o.tableId, { tableId: o.tableId, lane, orders: [o] });
      else { g.orders.push(o); if (LANE_RANK[lane] < LANE_RANK[g.lane]) g.lane = lane; }
    }
    for (const g of byTable.values()) g.orders.sort((a, b) => a.createdAt - b.createdAt);
    return [...byTable.values()];
  }, [orders]);
  const cols: { id: Lane; title: string; items: TableGroup[]; accent: string }[] = [
    { id: 'received', title: t('kds.new'), items: groups.filter((g) => g.lane === 'received'), accent: 'bg-sky-400' },
    { id: 'preparing', title: t('kds.cooking'), items: groups.filter((g) => g.lane === 'preparing'), accent: 'bg-orange-400' },
    { id: 'ready', title: t('kds.ready'), items: groups.filter((g) => g.lane === 'ready'), accent: 'bg-ok' },
  ];
  const late = orders.filter((o) => o.status !== 'ready' && serverNow - o.createdAt >= KITCHEN_LATE_MIN * 60000).length;

  return (
    <div className="min-h-dvh bg-kds-bg text-kds-text">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-kds-line bg-kds-bg/95 px-4 py-3 backdrop-blur">
        <Link to="/" className="flex items-center gap-2"><Logo size={30} /><h1 className="font-display text-xl font-semibold">{t('kds.title')}</h1></Link>
        <span className="font-mono text-2xl font-bold tabular">{clock(serverNow, true)}</span>
        <LiveBadge mode={mode} dark />
        <div className="flex gap-2 text-sm font-bold">
          <span className="rounded-lg bg-kds-card px-2.5 py-1 tabular">{orders.filter((o) => o.status !== 'ready').length} open</span>
          {late > 0 && <span className="rounded-lg bg-late/20 px-2.5 py-1 text-late tabular">{late} late</span>}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-kds-line p-1 text-sm font-bold">
            {(['oldest', 'priority'] as const).map((s) => (
              <button key={s} aria-pressed={sort === s} onClick={() => { setSort(s); storage.set('bs-kds-sort', s); }}
                className={cx('min-h-9 rounded-full px-4 py-2', sort === s ? 'bg-kds-text text-kds-bg' : 'text-kds-dim hover:text-kds-text')}>
                {s === 'oldest' ? t('kds.sortOldest') : t('kds.sortPriority')}
              </button>
            ))}
          </div>
          <button onClick={() => { if (!sound && unlockSound()) chimeOrder(); setSound((s) => !s); }} aria-pressed={sound}
            className={cx('inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-bold', sound ? 'border-ok bg-ok text-kds-bg' : 'border-kds-line text-kds-dim hover:text-kds-text')}>
            {sound ? <Bell className="size-4" aria-hidden /> : <BellOff className="size-4" aria-hidden />} {t('kds.sound')}
          </button>
          <LangToggle dark />
          <button onClick={lock} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-kds-line px-4 text-sm font-bold text-kds-dim hover:text-kds-text"><Lock className="size-4" aria-hidden /> {t('pin.lock')}</button>
        </div>
      </header>

      <main>
      <div className="flex flex-wrap gap-x-5 gap-y-1 px-4 pt-3 text-sm text-kds-dim">
        <span><span className="inline-block size-2.5 rounded-sm bg-ok" /> &lt; {KITCHEN_WARN_MIN} {t('common.min')}</span>
        <span><span className="inline-block size-2.5 rounded-sm bg-warn" /> {KITCHEN_WARN_MIN}–{KITCHEN_LATE_MIN} {t('common.min')}</span>
        <span><span className="inline-block size-2.5 rounded-sm bg-late" /> &gt; {KITCHEN_LATE_MIN} {t('common.min')}</span>
        <span className="inline-flex items-center gap-1.5"><Layers className="size-4" aria-hidden /> {t('kds.byTable')}</span>
        <span className="ml-auto inline-flex items-center gap-1.5"><Hand className="size-4" aria-hidden /> {t('kds.tapItem')}</span>
      </div>

      {q.isLoading ? (
        <div className="grid place-items-center py-32"><Spinner className="size-10" /></div>
      ) : (
        <div className="grid gap-4 p-4 lg:grid-cols-3">
          {cols.map((col) => (
            <section key={col.id} className="min-w-0">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold tracking-[0.15em] text-kds-dim uppercase">
                <span className={cx('size-2.5 rounded-full', col.accent)} />{col.title}
                <span className="rounded-md bg-kds-card px-2 py-0.5 text-kds-text tabular">{col.items.length}</span>
              </h2>
              <div className="space-y-4">
                {col.items.map((g) => <TableCard key={g.tableId} g={g} now={serverNow} fresh={g.orders.some((o) => fresh.has(o.id))} actions={actions} />)}
                {!col.items.length && (
                  <div className="rounded-2xl border-2 border-dashed border-kds-line px-4 py-10 text-center text-kds-dim">
                    {col.id === 'received' ? <><ChefHat className="mx-auto size-8 text-sky-300" aria-hidden /><p className="mt-2 font-bold">{t('kds.empty')}</p><p className="text-sm">{t('kds.emptySub')}</p></> : '—'}
                  </div>
                )}
              </div>
            </section>
          ))}
        </div>
      )}
      </main>
    </div>
  );
}

const STATUS_CHIP: Record<string, string> = {
  ready: 'bg-ok/20 text-ok', preparing: 'bg-orange-400/20 text-orange-300', received: 'bg-sky-400/20 text-sky-300',
};

function StatusChip({ status }: { status: string }) {
  const { t } = useLang();
  const Icon = status === 'ready' ? Check : status === 'preparing' ? Flame : CircleDot;
  return (
    <span className={cx('inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-black uppercase', STATUS_CHIP[status] ?? STATUS_CHIP.received)}>
      <Icon className="size-3.5" strokeWidth={status === 'ready' ? 3 : 2} aria-hidden /> {t(`status.${status}` as 'status.ready')}
    </span>
  );
}

function TableCard({ g, now, fresh, actions }: { g: TableGroup; now: number; fresh: boolean; actions: KitchenActions }) {
  const { t, L, lang } = useLang();
  const { orders, lane } = g;
  const many = orders.length > 1;
  const first = orders[0];
  const locked = orders.some((o) => actions.busy.has(o.id));
  const open = orders.filter((o) => o.status !== 'ready');
  // The timer shows the oldest order still being worked on (or, once all is ready, how long the oldest took)
  const age = open.length ? now - open[0].createdAt : (first.readyAt ?? now) - first.createdAt;
  const mins = age / 60000;
  const level = lane === 'ready' ? 'ready' : mins >= KITCHEN_LATE_MIN ? 'late' : mins >= KITCHEN_WARN_MIN ? 'warn' : 'ok';
  const ring = { ok: 'border-ok/60', warn: 'border-warn', late: 'border-late animate-pulse-late', ready: 'border-ok' }[level];
  const timer = { ok: 'bg-ok text-kds-bg', warn: 'bg-warn text-kds-bg', late: 'bg-late text-kds-bg', ready: 'bg-kds-line text-ok' }[level];
  const rush = orders.some((o) => o.rush);
  const large = orders.some((o) => o.large);
  const vip = orders.some((o) => o.vip);

  const advance = (from: Lane[], to: Lane) => orders.filter((o) => from.includes(o.status as Lane)).forEach((o) => actions.setOrder(o, to));
  const toggleRush = () => orders.filter((o) => o.rush === rush).forEach((o) => actions.toggleRush(o));

  return (
    <article className={cx('overflow-hidden rounded-2xl border-2 bg-kds-card shadow-xl', ring, fresh && 'animate-pop ring-4 ring-sky-400/60')}>
      <header className="flex items-start gap-3 border-b border-kds-line p-3">
        <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-kds-text font-display text-2xl font-bold text-kds-bg">{g.tableId}</div>
        <div className="min-w-0 flex-1">
          {many
            ? <p className="text-lg font-bold">{t('kds.orders', { n: orders.length })} <span className="text-base font-semibold text-kds-dim">· {orders.map((o) => `#${o.number}`).join(', ')}</span></p>
            : <p className="text-lg font-bold">#{first.number} <span className="text-base font-semibold text-kds-dim">· {clock(first.createdAt)}</span></p>}
          <div className="mt-1 flex flex-wrap gap-1.5">
            {rush && <span className="inline-flex items-center gap-1 rounded-md bg-late px-2 py-0.5 text-xs font-black text-kds-bg uppercase"><Zap className="size-3.5" aria-hidden />{t('kds.rush')}</span>}
            {large && <span className="rounded-md bg-sky-400 px-2 py-0.5 text-xs font-black text-kds-bg uppercase">{t('kds.large')}</span>}
            {vip && <span className="rounded-md bg-turmeric px-2 py-0.5 text-xs font-black text-kds-bg uppercase">★ {t('kds.vip')}</span>}
          </div>
        </div>
        <div className={cx('rounded-xl px-2.5 py-1.5 text-center font-mono text-xl font-bold tabular', timer)} title="Time since order">{elapsed(age)}</div>
      </header>
      {orders.map((o) => (
        <section key={o.id} aria-label={`#${o.number}`}>
          {many && (
            <p className="flex items-center gap-2 border-b border-kds-line bg-kds-bg/60 px-3 py-2 text-base font-bold">
              #{o.number} <span className="font-semibold text-kds-dim">· {clock(o.createdAt)}</span>
              <span className="ml-auto"><StatusChip status={o.status} /></span>
            </p>
          )}
          {o.note && <p className="flex items-start gap-2 border-b border-kds-line bg-warn/10 px-3 py-2 text-base font-semibold text-warn"><StickyNote className="mt-1 size-4 shrink-0" aria-hidden />{o.note}</p>}
          <ul className="divide-y divide-kds-line border-b border-kds-line">
            {o.items.map((i) => (
              <li key={i.id}>
                {/* One tap marks the dish ready; tapping a ready dish puts it back to cooking */}
                <button aria-pressed={i.status === 'ready'} onClick={() => actions.setItem(o, i.id, i.status === 'ready' ? 'preparing' : 'ready')}
                  className={cx('flex w-full items-start gap-3 px-3 py-3 text-left transition hover:bg-kds-line/50 active:bg-kds-line', i.status === 'ready' && 'opacity-85')}>
                  <span className="grid min-w-10 place-items-center rounded-lg bg-kds-line py-1 text-xl font-black tabular">{i.qty}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cx('block text-xl leading-tight font-bold', i.status === 'ready' && 'line-through')}>{L(i.name)}</span>
                    {lang === 'en' && <span className="mt-0.5 block text-sm text-kds-dim">{i.name.th}</span>}
                    {i.options.length > 0 && <span className="mt-1 block text-base font-semibold text-orange-300">{i.options.map((x) => L(x.name)).join(' · ')}</span>}
                    {i.combo.length > 0 && <span className="mt-1 flex items-start gap-1.5 text-sm text-kds-text/80"><CornerDownRight className="mt-0.5 size-4 shrink-0" aria-hidden />{i.combo.map((c) => L(c)).join(', ')}</span>}
                    {i.note && <span className="mt-1 block text-base font-bold text-warn">“{i.note}”</span>}
                  </span>
                  <span className="mt-1"><StatusChip status={i.status} /></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <footer className="flex flex-wrap gap-2 p-3">
        <button disabled={locked} onClick={toggleRush} aria-pressed={rush}
          className={cx('inline-flex min-h-12 items-center gap-1.5 rounded-xl border-2 px-4 text-base font-bold active:scale-95',
            rush ? 'border-late bg-late text-kds-bg' : 'border-kds-line text-kds-dim hover:border-late hover:text-late')}><Zap className="size-5" aria-hidden />{t('kds.rush')}</button>
        {lane === 'received' && <button disabled={locked} onClick={() => advance(['received'], 'preparing')} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-orange-400 text-lg font-black text-kds-bg hover:bg-orange-300 active:scale-[.98]"><Flame className="size-5" aria-hidden />{t('kds.start')}</button>}
        {lane === 'preparing' && <button disabled={locked} onClick={() => advance(['received', 'preparing'], 'ready')} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-ok text-lg font-black text-kds-bg hover:brightness-110 active:scale-[.98]"><Check className="size-5" strokeWidth={3} aria-hidden />{t('kds.done')}</button>}
        {lane === 'ready' && (
          <>
            <span className="order-first flex w-full items-center justify-center gap-2 pb-1 text-base font-bold text-ok"><ConciergeBell className="size-5 shrink-0" aria-hidden />{t('kds.waitingPickup')}</span>
            <button disabled={locked} onClick={() => advance(['ready'], 'preparing')} className="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-kds-line px-4 text-base font-bold whitespace-nowrap text-kds-dim hover:text-kds-text active:scale-95"><Undo2 className="size-5" aria-hidden />{t('kds.undo')}</button>
          </>
        )}
      </footer>
    </article>
  );
}
