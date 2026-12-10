import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Bell, BellOff, Check, ConciergeBell, Droplet, Hand, Lock, Receipt, RotateCcw, Utensils } from 'lucide-react';
import type { FloorTable, TableStatus } from '../lib/types-extra';
import { endpoints } from '../lib/api';
import { useLang, type TKey } from '../lib/i18n';
import { useLive } from '../lib/realtime';
import { chimeCall, unlockSound } from '../lib/sound';
import { ago, baht, clock, cx } from '../lib/format';
import { PinGate, usePin } from '../components/PinGate';
import { LiveBadge, Logo, Sheet, Spinner, useNow, useToast } from '../components/ui';
import { ConsoleLang, Divider, ToolButton, type Icon } from '../components/console';

export default function Staff() {
  return <PinGate role="staff"><StaffScreen /></PinGate>;
}

/** One colour per table state, used only for the dot and the label, so a full floor stays readable. */
const STATUS_STYLE: Record<TableStatus, { dot: string; text: string; tile: string }> = {
  empty: { dot: 'bg-con-line-strong', text: 'text-con-muted', tile: 'border-dashed border-con-line-strong bg-transparent' },
  ordering: { dot: 'bg-sky-500', text: 'text-sky-800', tile: 'border-con-line bg-con-surface' },
  waiting: { dot: 'bg-amber-500', text: 'text-amber-800', tile: 'border-con-line bg-con-surface' },
  eating: { dot: 'bg-leaf', text: 'text-leaf', tile: 'border-con-line bg-con-surface' },
  needs_bill: { dot: 'bg-chili', text: 'text-chili-deep', tile: 'border-chili/60 bg-chili/[0.04]' },
  paid: { dot: 'bg-violet-500', text: 'text-violet-800', tile: 'border-con-line bg-con-surface' },
};
const REASON_ICON: Record<string, Icon> = { water: Droplet, cutlery: Utensils, help: Hand, bill: Receipt };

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
  const openCalls = data?.calls.filter((c) => c.status === 'open').length ?? 0;

  return (
    <div className="min-h-dvh bg-con-bg text-con-text">
      <header className="sticky top-0 z-20 border-b border-con-line bg-con-surface">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2.5"><Logo size={26} /><h1 className="text-lg font-bold">{t('staff.title')}</h1></Link>
          <LiveBadge mode={mode} />
          <div className="ml-auto flex items-center gap-1.5">
            <ToolButton icon={sound ? Bell : BellOff} label={t('kds.sound')} pressed={sound}
              onClick={() => { if (!sound && unlockSound()) chimeCall(); setSound((s) => !s); }} />
            <Divider />
            <ConsoleLang />
            <ToolButton icon={Lock} label={t('pin.lock')} onClick={lock} />
          </div>
        </div>
      </header>

      <main>
      {!data ? <div className="grid place-items-center py-32 text-saffron-deep"><Spinner className="size-8" /></div> : (
        <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <section aria-label={t('staff.title')}>
            <div className="mb-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {(Object.keys(STATUS_STYLE) as TableStatus[]).map((s) => (
                <span key={s} className="flex items-center gap-1.5 text-con-muted">
                  <span className={cx('size-2 rounded-full', STATUS_STYLE[s].dot)} />{t(`t.${s}` as TKey)}
                  <b className="text-con-text tabular">{data.tables.filter((x) => x.status === s).length}</b>
                </span>
              ))}
            </div>
            {zones.map((z) => (
              <div key={z} className="mb-6">
                <h2 className="eyebrow mb-2.5">{z}</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {data.tables.filter((x) => x.zone === z).map((x) => <TableTile key={x.id} x={x} now={now} onOpen={() => setSelected(x.id)} />)}
                </div>
              </div>
            ))}
          </section>

          <aside className="space-y-5">
            <section className="panel">
              <div className="flex items-center gap-2 border-b border-con-line px-4 py-3">
                <ConciergeBell className="size-4 text-con-muted" aria-hidden />
                <h2 className="text-[0.95rem] font-bold">{t('staff.calls')}</h2>
                <span className={cx('ml-auto rounded-md px-2 py-0.5 text-xs font-bold tabular', openCalls ? 'bg-chili text-white' : 'bg-con-subtle text-con-muted')}>{openCalls}</span>
              </div>
              {!data.calls.length && <p className="px-4 py-8 text-center text-sm text-con-muted">{t('staff.noCalls')}</p>}
              <ul className="divide-y divide-con-line">
                {data.calls.map((c) => {
                  const I = REASON_ICON[c.reason] ?? Hand;
                  return (
                    <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                      <span className={cx('grid size-9 shrink-0 place-items-center rounded-lg', c.status === 'open' ? 'bg-chili/10 text-chili' : 'bg-con-subtle text-con-muted')}><I className="size-4" aria-hidden /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold">{c.tableId} · {t(`call.${c.reason}` as TKey)}</p>
                        <p className="text-xs text-con-muted">{ago(c.createdAt, now, lang)}{c.status === 'ack' && ` · ${t('call.ack')}`}</p>
                      </div>
                      {c.status === 'open' && <button className="cbtn cbtn-outline h-8 px-2.5 text-xs" onClick={() => act(() => endpoints.updateCall(pin, c.id, 'ack'))}>{t('staff.ack')}</button>}
                      <button className="cbtn cbtn-ok h-8 px-2.5 text-xs" onClick={() => act(() => endpoints.updateCall(pin, c.id, 'resolved'))}><Check className="size-3.5" aria-hidden />{t('staff.resolve')}</button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="panel">
              <div className="flex items-center gap-2 border-b border-con-line px-4 py-3">
                <Utensils className="size-4 text-con-muted" aria-hidden />
                <h2 className="text-[0.95rem] font-bold">{t('staff.ready')}</h2>
                <span className={cx('ml-auto rounded-md px-2 py-0.5 text-xs font-bold tabular', data.ready.length ? 'bg-leaf text-white' : 'bg-con-subtle text-con-muted')}>{data.ready.length}</span>
              </div>
              {!data.ready.length && <p className="px-4 py-8 text-center text-sm text-con-muted">{t('staff.noReady')}</p>}
              <ul className="divide-y divide-con-line">
                {data.ready.map((o) => (
                  <li key={o.id} className="px-4 py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-bold">{o.tableId} · #{o.number}</p>
                      <span className="text-xs text-con-muted">{o.readyAt && ago(o.readyAt, now, lang)}</span>
                    </div>
                    <p className="mt-1 text-sm text-con-muted">{o.items.map((i) => `${i.qty}× ${L(i.name)}`).join(', ')}</p>
                    <button className="cbtn cbtn-dark mt-2.5 w-full" onClick={() => act(() => endpoints.serve(pin, o.id), `${o.tableId} #${o.number} ✓`)}><Check className="size-4" aria-hidden />{t('staff.served')}</button>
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

function TableTile({ x, now, onOpen }: { x: FloorTable; now: number; onOpen: () => void }) {
  const { t, lang } = useLang();
  const s = STATUS_STYLE[x.status];
  return (
    <button onClick={onOpen} className={cx('relative flex min-h-28 flex-col rounded-xl border p-3.5 text-left transition-colors hover:border-con-line-strong hover:shadow-[0_2px_8px_rgb(36_27_22/0.06)]', s.tile)}>
      {x.openCalls > 0 && (
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-md bg-chili px-1.5 py-0.5 text-[0.7rem] font-bold text-white" title={t('staff.calls')}>
          <ConciergeBell className="size-3" aria-hidden />{x.openCalls}
        </span>
      )}
      <span className="flex items-baseline gap-2">
        <span className="text-2xl leading-none font-extrabold tracking-tight">{x.id}</span>
        <span className="text-xs text-con-muted">{x.seats} {t('staff.seats')}</span>
      </span>
      <span className={cx('mt-auto flex items-center gap-1.5 pt-3 text-sm font-semibold', s.text)}>
        <span className={cx('size-2 rounded-full', s.dot)} aria-hidden />{t(`t.${x.status}` as TKey)}
      </span>
      {x.since && <span className="mt-0.5 text-xs text-con-muted tabular">{ago(x.since, now, lang)}{x.total > 0 && ` · ${baht(x.total)}`}</span>}
    </button>
  );
}

function TableDetail({ x, onReset }: { x: FloorTable; onReset: () => void }) {
  const { t, lang } = useLang();
  const [confirm, setConfirm] = useState(false);
  const s = STATUS_STYLE[x.status];
  return (
    <div className="space-y-4 text-con-text">
      <dl className="divide-y divide-con-line rounded-xl border border-con-line bg-con-surface text-sm">
        <div className="flex justify-between px-4 py-2.5"><dt className="text-con-muted">{lang === 'th' ? 'สถานะ' : 'Status'}</dt><dd className={cx('flex items-center gap-1.5 font-semibold', s.text)}><span className={cx('size-2 rounded-full', s.dot)} />{t(`t.${x.status}` as TKey)}</dd></div>
        <div className="flex justify-between px-4 py-2.5"><dt className="text-con-muted">{lang === 'th' ? 'ที่นั่ง' : 'Seats'}</dt><dd className="font-semibold">{x.seats} · {x.zone}</dd></div>
        {x.since && <div className="flex justify-between px-4 py-2.5"><dt className="text-con-muted">{t('staff.since')}</dt><dd className="font-semibold tabular">{clock(x.since)} · {ago(x.since, Date.now(), lang)}</dd></div>}
        {x.total > 0 && <div className="flex justify-between px-4 py-2.5"><dt className="text-con-muted">{t('common.total')}</dt><dd className="font-semibold tabular">{baht(x.total)} · {x.activeOrders} {lang === 'th' ? 'ออเดอร์ค้าง' : 'active'}</dd></div>}
      </dl>
      <a href={`/t/${x.id}`} target="_blank" rel="noreferrer" className="cbtn cbtn-outline w-full">{t('staff.openGuest')}<ArrowUpRight className="size-4" aria-hidden /></a>
      {x.sessionId ? (
        confirm ? (
          <div className="rounded-xl border border-chili/30 bg-chili/5 p-4">
            <p className="mb-3 text-sm font-semibold">{t('staff.resetConfirm')}</p>
            <div className="flex gap-2">
              <button className="cbtn cbtn-outline flex-1" onClick={() => setConfirm(false)}>{t('common.cancel')}</button>
              <button className="cbtn cbtn-primary flex-1" onClick={onReset}>{t('staff.reset')}</button>
            </div>
          </div>
        ) : <button className="cbtn cbtn-primary w-full" onClick={() => (x.status === 'paid' ? onReset() : setConfirm(true))}><RotateCcw className="size-4" aria-hidden />{t('staff.reset')}</button>
      ) : <p className="text-center text-sm text-con-muted">{t('staff.noSession')}</p>}
    </div>
  );
}
