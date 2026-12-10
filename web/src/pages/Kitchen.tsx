import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, BellOff, Check, CircleCheck, Circle, Crown, Flame, Lock, StickyNote, Undo2, Users, Zap } from 'lucide-react';
import { KITCHEN_LATE_MIN, KITCHEN_WARN_MIN } from '../../../shared/config';
import type { ItemStatus, KitchenOrder } from '../lib/types-extra';
import { endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { useLive } from '../lib/realtime';
import { chimeOrder, unlockSound } from '../lib/sound';
import { clock, cx, elapsed } from '../lib/format';
import { storage } from '../lib/storage';
import { PinGate, usePin } from '../components/PinGate';
import { LiveBadge, Logo, Spinner, useNow, useToast } from '../components/ui';
import { ConsoleLang, Divider, Segmented, ToolButton, useTx } from '../components/console';

export default function Kitchen() {
  return <PinGate role="kitchen" dark><KitchenScreen /></PinGate>;
}

type Sort = 'oldest' | 'priority';
type Level = 'ok' | 'warn' | 'late' | 'ready';

function KitchenScreen() {
  const { t } = useLang();
  const tx = useTx();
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
        setTimeout(() => setFresh(new Set()), 6000);
      }
    }
    seen.current = ids;
  }, [q.data, sound]);

  const act = async (fn: () => Promise<unknown>) => {
    try { await fn(); await qc.invalidateQueries({ queryKey: ['kitchen'] }); }
    catch (e) { if (!onAuthError(e)) toast(e instanceof Error ? e.message : 'Error', 'error'); }
  };

  const orders = useMemo(() => {
    const list = [...(q.data?.orders ?? [])];
    const prio = (o: KitchenOrder) => (o.rush ? 4 : 0) + (o.vip ? 2 : 0) + (o.large ? 1 : 0);
    list.sort((a, b) => (sort === 'priority' ? prio(b) - prio(a) : 0) || a.createdAt - b.createdAt);
    return list;
  }, [q.data, sort]);
  const cols: { id: string; title: string; items: KitchenOrder[]; dot: string; empty: string }[] = [
    { id: 'received', title: t('kds.new'), items: orders.filter((o) => o.status === 'received'), dot: 'bg-sky-400', empty: t('kds.emptySub') },
    { id: 'preparing', title: t('kds.cooking'), items: orders.filter((o) => o.status === 'preparing'), dot: 'bg-amber-400', empty: tx('Start a ticket to move it here', 'กดเริ่มที่ออเดอร์เพื่อย้ายมาที่นี่') },
    { id: 'ready', title: t('kds.ready'), items: orders.filter((o) => o.status === 'ready'), dot: 'bg-ok', empty: tx('Finished dishes wait here for a server', 'อาหารที่เสร็จแล้วรอพนักงานมารับที่นี่') },
  ];
  const open = orders.filter((o) => o.status !== 'ready').length;
  const late = orders.filter((o) => o.status !== 'ready' && serverNow - o.createdAt >= KITCHEN_LATE_MIN * 60000).length;

  return (
    <div className="flex min-h-dvh flex-col bg-kds-bg text-kds-text lg:h-dvh">
      <header className="sticky top-0 z-20 border-b border-kds-line bg-kds-bg">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2.5">
            <Logo size={26} />
            <h1 className="text-lg font-bold">{t('kds.title')}</h1>
          </Link>
          <Divider dark />
          <span className="font-mono text-xl font-semibold tabular">{clock(serverNow, true)}</span>
          <LiveBadge mode={mode} dark />
          <Divider dark />
          <p className="flex items-center gap-3 text-sm">
            <span><b className="tabular">{open}</b> <span className="text-kds-dim">{tx('open', 'ค้างอยู่')}</span></span>
            <span className={cx(late ? 'text-late' : 'text-kds-dim')}><b className="tabular">{late}</b> {tx('late', 'ล่าช้า')}</span>
          </p>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Segmented dark size="sm" label={tx('Sort tickets', 'เรียงออเดอร์')} value={sort}
              onChange={(s) => { setSort(s); storage.set('bs-kds-sort', s); }}
              options={[{ id: 'oldest', label: t('kds.sortOldest') }, { id: 'priority', label: t('kds.sortPriority') }]} />
            <ToolButton dark icon={sound ? Bell : BellOff} label={t('kds.sound')} pressed={sound}
              onClick={() => { if (!sound && unlockSound()) chimeOrder(); setSound((s) => !s); }} />
            <ConsoleLang dark />
            <ToolButton dark icon={Lock} label={t('pin.lock')} onClick={lock} />
          </div>
        </div>
      </header>

      <main className="min-h-0 flex-1">
        {q.isLoading ? (
          <div className="grid place-items-center py-32"><Spinner className="size-10" /></div>
        ) : (
          <div className="grid h-full gap-3 p-3 lg:grid-cols-3">
            {cols.map((col) => (
              <section key={col.id} aria-labelledby={`col-${col.id}`} className="flex min-h-0 min-w-0 flex-col rounded-xl bg-kds-col">
                <h2 id={`col-${col.id}`} className="flex items-center gap-2 px-4 pt-3 pb-2.5 text-sm font-bold">
                  <span className={cx('size-2 rounded-full', col.dot)} aria-hidden />
                  {col.title}
                  <span className="ml-auto rounded-md bg-kds-line px-2 py-0.5 text-xs text-kds-text tabular">{col.items.length}</span>
                </h2>
                <div className="flex-1 space-y-3 px-2.5 pb-2.5 lg:overflow-y-auto">
                  {col.items.map((o) => <Ticket key={o.id} o={o} now={serverNow} fresh={fresh.has(o.id)} act={act} pin={pin} />)}
                  {!col.items.length && (
                    <div className="grid place-items-center rounded-lg border border-dashed border-kds-line px-4 py-12 text-center">
                      <p className="text-sm font-semibold text-kds-dim">{col.id === 'received' ? t('kds.empty') : tx('Nothing here', 'ยังไม่มีออเดอร์')}</p>
                      <p className="mt-1 max-w-56 text-xs text-kds-dim/80">{col.empty}</p>
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <footer className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-kds-line px-4 py-2 text-xs text-kds-dim">
        <span className="font-semibold">{tx('Ticket age', 'อายุออเดอร์')}</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-ok" />{tx(`under ${KITCHEN_WARN_MIN} min`, `ไม่ถึง ${KITCHEN_WARN_MIN} นาที`)}</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-warn" />{KITCHEN_WARN_MIN}–{KITCHEN_LATE_MIN} {t('common.min')}</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-late" />{tx(`over ${KITCHEN_LATE_MIN} min`, `เกิน ${KITCHEN_LATE_MIN} นาที`)}</span>
        <span className="ml-auto">{t('kds.tapItem')}</span>
      </footer>
    </div>
  );
}

const NEXT: Record<string, ItemStatus> = { received: 'preparing', preparing: 'ready', ready: 'preparing' };

const LEVEL: Record<Level, { stripe: string; timer: string }> = {
  ok: { stripe: 'bg-ok', timer: 'bg-ok/12 text-ok' },
  warn: { stripe: 'bg-warn', timer: 'bg-warn/15 text-warn' },
  late: { stripe: 'bg-late', timer: 'bg-late text-kds-bg animate-pulse-late' },
  ready: { stripe: 'bg-kds-line', timer: 'text-kds-dim' },
};

function Tag({ icon: I, children, className }: { icon?: typeof Zap; children: string; className: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[0.7rem] font-bold tracking-wide uppercase', className)}>
      {I && <I className="size-3" aria-hidden />}{children}
    </span>
  );
}

function ItemMark({ status }: { status: ItemStatus }) {
  if (status === 'ready') return <CircleCheck className="size-5 text-ok" aria-hidden />;
  if (status === 'preparing') return <Flame className="size-5 text-amber-400" aria-hidden />;
  return <Circle className="size-5 text-kds-dim/70" aria-hidden />;
}

function Ticket({ o, now, fresh, act, pin }: { o: KitchenOrder; now: number; fresh: boolean; act: (fn: () => Promise<unknown>) => Promise<void>; pin: string }) {
  const { t, L, lang } = useLang();
  const age = now - o.createdAt;
  const mins = age / 60000;
  const level: Level = o.status === 'ready' ? 'ready' : mins >= KITCHEN_LATE_MIN ? 'late' : mins >= KITCHEN_WARN_MIN ? 'warn' : 'ok';
  const done = o.items.filter((i) => i.status === 'ready').length;

  return (
    <article className={cx('relative overflow-hidden rounded-lg border border-kds-line bg-kds-card', fresh && 'animate-pop ring-2 ring-sky-400/70')}>
      <span className={cx('absolute inset-y-0 left-0 w-1', LEVEL[level].stripe)} aria-hidden />
      <header className="flex items-center gap-3 py-2.5 pr-3 pl-4">
        <div className="text-2xl leading-none font-extrabold tracking-tight">{o.tableId}</div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-kds-dim tabular">#{o.number} · {clock(o.createdAt)} · {done}/{o.items.length} {t('status.ready').toLowerCase()}</p>
          {(o.rush || o.large || o.vip) && (
            <div className="mt-1 flex flex-wrap gap-1">
              {o.rush && <Tag icon={Zap} className="bg-late/15 text-late">{t('kds.rush')}</Tag>}
              {o.large && <Tag icon={Users} className="bg-sky-400/15 text-sky-300">{t('kds.large')}</Tag>}
              {o.vip && <Tag icon={Crown} className="bg-turmeric/15 text-turmeric">{t('kds.vip')}</Tag>}
            </div>
          )}
        </div>
        <div className={cx('rounded-md px-2 py-1 font-mono text-lg font-semibold tabular', LEVEL[level].timer)} title="Time since order">
          {elapsed(o.status === 'ready' && o.readyAt ? o.readyAt - o.createdAt : age)}
        </div>
      </header>

      {o.note && (
        <p className="mx-3 mb-2 ml-4 flex items-start gap-2 rounded-md bg-warn/10 px-2.5 py-1.5 text-sm font-semibold text-warn">
          <StickyNote className="mt-0.5 size-4 shrink-0" aria-hidden />{o.note}
        </p>
      )}

      <ul className="border-t border-kds-line">
        {o.items.map((i) => (
          <li key={i.id} className="border-b border-kds-line/60 last:border-b-0">
            <button disabled={o.status === 'ready'} onClick={() => act(() => endpoints.kitchenItem(pin, i.id, NEXT[i.status] ?? 'preparing'))}
              aria-label={`${i.qty} × ${L(i.name)}: ${t(`status.${i.status}` as 'status.ready')}`}
              className="flex w-full items-start gap-3 py-2 pr-3 pl-4 text-left transition-colors hover:bg-white/[0.03] disabled:hover:bg-transparent">
              <span className="mt-0.5"><ItemMark status={i.status} /></span>
              <span className="w-7 shrink-0 pt-px font-mono text-base font-bold tabular">{i.qty}×</span>
              <span className={cx('min-w-0 flex-1', i.status === 'ready' && 'opacity-55')}>
                <span className={cx('block text-base leading-snug font-semibold', i.status === 'ready' && 'line-through decoration-kds-dim')}>{L(i.name)}</span>
                {lang === 'en' && <span className="block text-xs text-kds-dim">{i.name.th}</span>}
                {i.options.length > 0 && <span className="mt-0.5 block text-sm text-amber-200/90">{i.options.map((x) => L(x.name)).join(' · ')}</span>}
                {i.combo.length > 0 && <span className="mt-0.5 block text-xs text-kds-dim">+ {i.combo.map((c) => L(c)).join(', ')}</span>}
                {i.note && <span className="mt-0.5 block text-sm font-semibold text-warn">“{i.note}”</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <footer className="flex gap-2 border-t border-kds-line py-2.5 pr-3 pl-4">
        <button onClick={() => act(() => endpoints.kitchenOrder(pin, o.id, { rush: !o.rush }))} aria-pressed={o.rush} title={t('kds.rush')}
          className={cx('inline-flex h-11 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold transition-colors',
            o.rush ? 'border-late/50 bg-late/15 text-late' : 'border-kds-line text-kds-dim hover:text-kds-text')}>
          <Zap className="size-4" aria-hidden /><span>{t('kds.rush')}</span>
        </button>
        {o.status === 'received' && (
          <button onClick={() => act(() => endpoints.kitchenOrder(pin, o.id, { status: 'preparing' }))}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-amber-400 text-base font-bold text-kds-bg hover:bg-amber-300">
            <Flame className="size-4" aria-hidden />{t('kds.start')}
          </button>
        )}
        {o.status === 'preparing' && (
          <button onClick={() => act(() => endpoints.kitchenOrder(pin, o.id, { status: 'ready' }))}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-ok text-base font-bold text-kds-bg hover:brightness-110">
            <Check className="size-5" aria-hidden />{t('kds.done')}
          </button>
        )}
        {o.status === 'ready' && (
          <>
            <span className="flex h-11 flex-1 items-center justify-center rounded-lg bg-ok/10 text-sm font-semibold text-ok">{t('kds.waitingPickup')}</span>
            <button onClick={() => act(() => endpoints.kitchenOrder(pin, o.id, { status: 'preparing' }))} title={t('kds.undo')}
              className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-kds-line px-3 text-sm font-semibold text-kds-dim hover:text-kds-text">
              <Undo2 className="size-4" aria-hidden /><span className="hidden xl:inline">{t('kds.undo')}</span><span className="sr-only xl:hidden">{t('kds.undo')}</span>
            </button>
          </>
        )}
      </footer>
    </article>
  );
}
