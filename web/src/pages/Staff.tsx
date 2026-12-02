import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { FloorTable, TableStatus } from '../lib/types-extra';
import { endpoints } from '../lib/api';
import { useLang, type TKey } from '../lib/i18n';
import { useLive } from '../lib/realtime';
import { chimeCall, unlockSound } from '../lib/sound';
import { ago, baht, clock, cx } from '../lib/format';
import { PinGate, usePin } from '../components/PinGate';
import { LangToggle, LiveBadge, Logo, Sheet, Spinner, useNow, useToast } from '../components/ui';

export default function Staff() {
  return <PinGate role="staff"><StaffScreen /></PinGate>;
}

const STATUS_STYLE: Record<TableStatus, { bg: string; dot: string; icon: string }> = {
  empty: { bg: 'bg-paper border-line text-muted', dot: 'bg-gray-300', icon: '·' },
  ordering: { bg: 'bg-sky-50 border-sky-300 text-sky-900', dot: 'bg-sky-400', icon: '📖' },
  waiting: { bg: 'bg-orange-50 border-orange-300 text-orange-900', dot: 'bg-orange-400', icon: '⏳' },
  eating: { bg: 'bg-leaf-soft border-leaf/50 text-green-900', dot: 'bg-leaf', icon: '🍽️' },
  needs_bill: { bg: 'bg-chili/10 border-chili text-chili-deep', dot: 'bg-chili', icon: '🧾' },
  paid: { bg: 'bg-violet-50 border-violet-300 text-violet-900', dot: 'bg-violet-400', icon: '✓' },
};
const REASON_ICON: Record<string, string> = { water: '💧', cutlery: '🥄', help: '🙋', bill: '🧾' };

function StaffScreen() {
  const { t, L, lang } = useLang();
  const { pin, lock, onAuthError } = usePin();
  const qc = useQueryClient();
  const toast = useToast();
  const now = useNow(15000);
  const [sound, setSound] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['floor'], queryFn: () => endpoints.floor(pin) });
  useEffect(() => { if (q.error) onAuthError(q.error); }, [q.error, onAuthError]);
  const mode = useLive(['staff'], () => void qc.invalidateQueries({ queryKey: ['floor'] }));

  const seenCalls = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!q.data) return;
    const ids = new Set(q.data.calls.filter((c) => c.status === 'open').map((c) => c.id));
    if (seenCalls.current && [...ids].some((id) => !seenCalls.current!.has(id)) && sound) chimeCall();
    seenCalls.current = ids;
  }, [q.data, sound]);

  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    try { await fn(); if (ok) toast(ok); await qc.invalidateQueries({ queryKey: ['floor'] }); }
    catch (e) { if (!onAuthError(e)) toast(e instanceof Error ? e.message : 'Error', 'error'); }
  };

  const data = q.data;
  const zones = data ? [...new Set(data.tables.map((x) => x.zone))] : [];
  const table = data?.tables.find((x) => x.id === selected) ?? null;

  return (
    <div className="paper min-h-dvh">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 bg-paper/80 px-4 py-3 backdrop-blur-xl after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-gradient-to-r after:from-leaf after:via-saffron after:to-teal after:opacity-70">
        <Link to="/" className="flex items-center gap-2"><Logo size={30} /><h1 className="font-display text-xl font-semibold">{t('staff.title')}</h1></Link>
        <LiveBadge mode={mode} />
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => { if (!sound && unlockSound()) chimeCall(); setSound((s) => !s); }} aria-pressed={sound}
            className={cx('rounded-full px-3 py-1.5 text-xs font-bold', sound ? 'bg-leaf text-white' : 'bg-sand text-cocoa')}>{sound ? '🔔' : '🔕'} {t('kds.sound')}</button>
          <LangToggle />
          <button onClick={lock} className="rounded-full bg-sand px-3 py-1.5 text-xs font-bold text-cocoa">🔒 {t('pin.lock')}</button>
        </div>
      </header>

      <main>
      {!data ? <div className="grid place-items-center py-32 text-saffron-deep"><Spinner className="size-10" /></div> : (
        <div className="grid gap-5 p-4 lg:grid-cols-[1fr_24rem]">
          <section>
            <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold text-cocoa">
              {(Object.keys(STATUS_STYLE) as TableStatus[]).map((s) => (
                <span key={s} className="flex items-center gap-1.5">
                  <span className={cx('size-2.5 rounded-full', STATUS_STYLE[s].dot)} />{t(`t.${s}` as TKey)}
                  <b className="tabular">{data.tables.filter((x) => x.status === s).length}</b>
                </span>
              ))}
            </div>
            {zones.map((z) => (
              <div key={z} className="mb-5">
                <h2 className="mb-2 text-xs font-bold tracking-[0.18em] text-muted uppercase">{z}</h2>
                <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {data.tables.filter((x) => x.zone === z).map((x, i) => <TableTile key={x.id} i={i} x={x} now={now} onOpen={() => setSelected(x.id)} />)}
                </div>
              </div>
            ))}
          </section>

          <aside className="space-y-5">
            <section className="card p-4">
              <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold">🛎️ {t('staff.calls')}
                <span className="rounded-full bg-chili px-2 text-sm text-white tabular">{data.calls.filter((c) => c.status === 'open').length}</span></h2>
              {!data.calls.length && <p className="py-4 text-center text-sm text-muted">{t('staff.noCalls')}</p>}
              <ul className="space-y-2">
                {data.calls.map((c) => (
                  <li key={c.id} className={cx('flex items-center gap-3 rounded-2xl p-3', c.status === 'open' ? 'bg-chili/10 ring-2 ring-chili/40' : 'bg-sand/60')}>
                    <span className="text-2xl" aria-hidden>{REASON_ICON[c.reason]}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{c.tableId} · {t(`call.${c.reason}` as TKey)}</p>
                      <p className="text-xs text-muted">{ago(c.createdAt, now, lang)}{c.status === 'ack' && ` · ${t('call.ack')}`}</p>
                    </div>
                    {c.status === 'open' && <button className="rounded-full bg-ink px-3 py-2 text-xs font-bold text-cream" onClick={() => act(() => endpoints.updateCall(pin, c.id, 'ack'))}>{t('staff.ack')}</button>}
                    <button className="rounded-full bg-leaf px-3 py-2 text-xs font-bold text-white" onClick={() => act(() => endpoints.updateCall(pin, c.id, 'resolved'))}>✓ {t('staff.resolve')}</button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card p-4">
              <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold">🍛 {t('staff.ready')}
                <span className="rounded-full bg-leaf px-2 text-sm text-white tabular">{data.ready.length}</span></h2>
              {!data.ready.length && <p className="py-4 text-center text-sm text-muted">{t('staff.noReady')}</p>}
              <ul className="space-y-2">
                {data.ready.map((o) => (
                  <li key={o.id} className="rounded-2xl bg-saffron/15 p-3 ring-1 ring-saffron/40">
                    <div className="flex items-center justify-between">
                      <p className="font-bold">{o.tableId} · #{o.number}</p>
                      <span className="text-xs text-muted">{o.readyAt && ago(o.readyAt, now, lang)}</span>
                    </div>
                    <p className="mt-1 text-sm text-cocoa">{o.items.map((i) => `${i.qty}× ${L(i.name)}`).join(', ')}</p>
                    <button className="btn btn-primary mt-2 w-full py-2.5 text-sm" onClick={() => act(() => endpoints.serve(pin, o.id), `${o.tableId} #${o.number} ✓`)}>✓ {t('staff.served')}</button>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      )}
      </main>

      <Sheet open={!!table} onClose={() => setSelected(null)} title={table ? `${t('common.table')} ${table.id.slice(1)}` : ''}>
        {table && <TableDetail x={table} onReset={() => act(() => endpoints.resetTable(pin, table.id), `${table.id} ✓`).then(() => setSelected(null))} />}
      </Sheet>
    </div>
  );
}

function TableTile({ x, now, onOpen, i }: { x: FloorTable; now: number; onOpen: () => void; i: number }) {
  const { t, lang } = useLang();
  const s = STATUS_STYLE[x.status];
  return (
    <button onClick={onOpen} style={{ ['--i' as string]: i }} className={cx('lift relative flex min-h-32 flex-col rounded-2xl border-2 p-3 text-left shadow-soft', s.bg)}>
      <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[0.9rem]" aria-hidden><span className={cx('absolute -right-8 -bottom-8 size-24 rounded-full opacity-25 blur-xl', s.dot)} /></span>
      {x.openCalls > 0 && <span className="absolute -top-2 -right-2 grid size-7 animate-bounce place-items-center rounded-full bg-chili text-sm font-bold text-white shadow">🛎️</span>}
      <div className="flex items-start justify-between">
        <span className="font-display text-3xl font-semibold text-ink">{x.id}</span>
        <span className="text-xl" aria-hidden>{s.icon}</span>
      </div>
      <span className="text-xs font-semibold opacity-90">{x.seats} {t('staff.seats')}</span>
      <span className="mt-auto pt-2 text-sm font-bold">{t(`t.${x.status}` as TKey)}</span>
      {x.since && <span className="text-xs opacity-90">{ago(x.since, now, lang)}{x.total > 0 && ` · ${baht(x.total)}`}</span>}
    </button>
  );
}

function TableDetail({ x, onReset }: { x: FloorTable; onReset: () => void }) {
  const { t, lang } = useLang();
  const [confirm, setConfirm] = useState(false);
  const s = STATUS_STYLE[x.status];
  return (
    <div className="space-y-4">
      <div className={cx('rounded-2xl border-2 p-4', s.bg)}>
        <p className="text-lg font-bold">{s.icon} {t(`t.${x.status}` as TKey)}</p>
        <p className="text-sm">{x.seats} {t('staff.seats')} · {x.zone}</p>
        {x.since && <p className="text-sm">{t('staff.since')} {clock(x.since)} · {ago(x.since, Date.now(), lang)}</p>}
        {x.total > 0 && <p className="mt-1 font-bold">{baht(x.total)} · {x.activeOrders} active</p>}
      </div>
      <a href={`/t/${x.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost w-full">↗ {t('staff.openGuest')}</a>
      {x.sessionId ? (
        confirm ? (
          <div className="rounded-2xl bg-chili/10 p-4">
            <p className="mb-3 text-sm font-semibold">{t('staff.resetConfirm')}</p>
            <div className="flex gap-2">
              <button className="btn btn-ghost flex-1" onClick={() => setConfirm(false)}>{t('common.cancel')}</button>
              <button className="btn btn-primary flex-1" onClick={onReset}>{t('staff.reset')}</button>
            </div>
          </div>
        ) : <button className="btn btn-primary w-full" onClick={() => (x.status === 'paid' ? onReset() : setConfirm(true))}>↺ {t('staff.reset')}</button>
      ) : <p className="text-center text-sm text-muted">{t('staff.noSession')}</p>}
    </div>
  );
}
