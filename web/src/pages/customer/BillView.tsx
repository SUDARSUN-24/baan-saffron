import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { MAX_SPLIT_PEOPLE, TIP_PRESETS } from '../../../../shared/config';
import { computeTotals, couponDiscount, PricingError, splitByItems, splitEqual, unitsOf, type BillTotals } from '../../../../shared/pricing';
import type { BillPart, SplitMode } from '../../lib/types-extra';
import { endpoints } from '../../lib/api';
import { useLang } from '../../lib/i18n';
import { baht, cx } from '../../lib/format';
import { Check, Flame, Gift, HandHeart, Pencil, Receipt, Smartphone, Star, Users } from 'lucide-react';
import { DemoBanner, Empty, Spinner, useToast } from '../../components/ui';
import { useCustomer } from './CustomerApp';
import PaymentSheet from './PaymentSheet';

export default function BillView() {
  const { t } = useLang();
  const { view, setTab } = useCustomer();
  const [editing, setEditing] = useState(false);
  const lines = view.orders.flatMap((o) => o.items);
  const bill = view.bill;
  const anyPaid = bill?.parts.some((p) => p.status === 'paid') ?? false;

  useEffect(() => { if (anyPaid) setEditing(false); }, [anyPaid]);

  if (view.session.status === 'paid' || bill?.status === 'paid') return <PaidView />;
  if (!lines.length) return <Empty icon={Receipt} title={t('bill.empty')} sub={t('bill.emptySub')}><button className="btn btn-primary" onClick={() => setTab('menu')}>{t('nav.menu')}</button></Empty>;
  if (bill && bill.status === 'open' && !editing) return <PartsView onChange={() => setEditing(true)} />;
  return <Builder onDone={() => setEditing(false)} />;
}

function Builder({ onDone }: { onDone: () => void }) {
  const { t, L } = useLang();
  const { view, refresh } = useCustomer();
  const toast = useToast();
  const lines = view.orders.flatMap((o) => o.items);
  const usable = view.coupons.filter((c) => !c.used);
  const [couponId, setCouponId] = useState<string | null>(() => {
    // Pre-select the reward that saves the most
    const best = [...usable].sort((a, b) => couponDiscount(b, lines) - couponDiscount(a, lines))[0];
    return best && couponDiscount(best, lines) > 0 ? best.id : null;
  });
  const [tipPct, setTipPct] = useState<number>(view.bill?.tipPct ?? 0);
  const [customTip, setCustomTip] = useState(false);
  const [mode, setMode] = useState<SplitMode>('none');
  const [people, setPeople] = useState(2);
  const [assign, setAssign] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const units = useMemo(() => unitsOf(lines), [lines]);
  const nameOf = new Map(lines.map((l) => [l.id, l]));
  const coupon = usable.find((c) => c.id === couponId) ?? null;

  let totals: BillTotals | null = null;
  let shares: number[] = [];
  let splitError: string | null = null;
  try {
    totals = computeTotals(lines, coupon, { pct: tipPct });
    if (mode === 'equal') shares = splitEqual(totals.total, people);
    if (mode === 'items') shares = splitByItems(units, assign, people, totals).map((p) => p.amount);
  } catch (e) {
    if (e instanceof PricingError) splitError = e.message; else throw e;
  }
  const cooking = view.orders.some((o) => o.status !== 'served');

  const submit = async () => {
    setBusy(true);
    try {
      await endpoints.createBill(view.session.id, {
        couponId, tip: { pct: tipPct },
        split: mode === 'none' ? { mode } : mode === 'equal' ? { mode, people } : { mode, people, assign },
      });
      refresh();
      onDone();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Error', 'error');
    } finally { setBusy(false); }
  };

  // Group identical lines for the summary
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">{t('bill.title')}</h1>
      {view.bill?.status === 'void' && <p className="rounded-xl bg-saffron/20 p-3 text-sm font-semibold">{t('bill.stale')}</p>}

      <section className="card p-4">
        <ul className="space-y-2 text-sm">
          {lines.map((l) => (
            <li key={l.id} className="flex gap-2">
              <span className="font-bold tabular">{l.qty}×</span>
              <span className="flex-1">{L(l.name)}{l.options.length > 0 && <span className="block text-xs text-muted">{l.options.map((o) => L(o.name)).join(' · ')}</span>}</span>
              <span className="font-semibold tabular">{baht(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
      </section>

      {usable.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-2 flex items-center gap-2 font-semibold"><Gift className="size-4.5 text-cobalt" aria-hidden /> {t('bill.coupon')}</h2>
          <div className="flex flex-wrap gap-2">
            <button role="radio" aria-checked={!couponId} className="chip" onClick={() => setCouponId(null)}>{t('bill.noCoupon')}</button>
            {usable.map((c) => (
              <button key={c.id} role="radio" aria-checked={couponId === c.id} className="chip" onClick={() => setCouponId(c.id)}>
                {L(c.label)} <span className="opacity-70">−{baht(couponDiscount(c, lines))}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="card p-4">
        <h2 className="mb-2 flex items-center gap-2 font-semibold"><HandHeart className="size-4.5 text-cobalt" aria-hidden /> {t('bill.tip')}</h2>
        <div className="flex flex-wrap gap-2">
          {TIP_PRESETS.map((p) => (
            <button key={p} role="radio" aria-checked={!customTip && tipPct === p} className="chip" onClick={() => { setCustomTip(false); setTipPct(p); }}>{p}%</button>
          ))}
          <button role="radio" aria-checked={customTip} className="chip" onClick={() => setCustomTip(true)}>{t('bill.custom')}</button>
          {customTip && (
            <label className="flex items-center gap-1.5">
              <input type="number" inputMode="numeric" min={0} max={30} value={tipPct} className="input w-20 !py-1.5 text-center"
                onChange={(e) => setTipPct(Math.max(0, Math.min(30, Math.round(Number(e.target.value) || 0))))} aria-label="Tip percent" />
              <span className="font-bold">%</span>
            </label>
          )}
        </div>
      </section>

      <section className="card p-4">
        <h2 className="mb-2 flex items-center gap-2 font-semibold"><Users className="size-4.5 text-cobalt" aria-hidden /> {t('bill.split')}</h2>
        <div className="flex flex-wrap gap-2">
          {(['none', 'equal', 'items'] as const).map((m) => (
            <button key={m} role="radio" aria-checked={mode === m} className="chip" onClick={() => setMode(m)}>
              {m === 'none' ? t('bill.splitNone') : m === 'equal' ? t('bill.splitEqual') : t('bill.splitItems')}
            </button>
          ))}
        </div>
        {mode !== 'none' && (
          <div className="mt-4 flex items-center justify-between">
            <span className="font-semibold">{t('bill.people')}</span>
            <div className="flex items-center rounded-full bg-sand p-1">
              <button className="grid size-9 place-items-center rounded-full text-lg font-bold" onClick={() => setPeople((p) => Math.max(2, p - 1))} aria-label="Fewer people">−</button>
              <span className="w-8 text-center font-bold tabular">{people}</span>
              <button className="grid size-9 place-items-center rounded-full text-lg font-bold" onClick={() => setPeople((p) => Math.min(MAX_SPLIT_PEOPLE, p + 1))} aria-label="More people">+</button>
            </div>
          </div>
        )}
        {mode === 'items' && (
          <div className="mt-4">
            <p className="mb-2 text-xs text-muted">{t('bill.assignHint')}</p>
            <ul className="space-y-2.5">
              {units.map((u) => {
                const line = nameOf.get(u.orderItemId)!;
                return (
                  <li key={u.key} className="rounded-2xl bg-sand/50 p-2.5">
                    <div className="mb-1.5 flex justify-between text-sm font-semibold"><span>{L(line.name)}</span><span className="tabular">{baht(u.amount)}</span></div>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from({ length: people }, (_, p) => (
                        <button key={p} role="radio" aria-checked={assign[u.key] === p} onClick={() => setAssign((a) => ({ ...a, [u.key]: p }))}
                          className={cx('size-9 rounded-full text-sm font-bold transition', assign[u.key] === p ? 'bg-chili text-white' : 'bg-paper ring-1 ring-line')}
                          aria-label={`${t('bill.person')} ${p + 1}`}>P{p + 1}</button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {mode !== 'none' && totals && !splitError && (
          <ul className="mt-4 grid grid-cols-2 gap-2">
            {shares.map((s, i) => (
              <li key={i} className="flex justify-between rounded-xl bg-saffron/15 px-3 py-2 text-sm font-bold"><span>{t('bill.person')} {i + 1}</span><span className="tabular">{baht(s)}</span></li>
            ))}
          </ul>
        )}
        {splitError && mode === 'items' && <p className="mt-3 text-sm font-semibold text-chili">{splitError}</p>}
      </section>

      {totals && <Totals totals={totals} />}
      {cooking && <p className="text-center text-xs text-muted"><Flame className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />{t('bill.stillCooking')}</p>}
      <button className="btn btn-primary w-full py-4 text-base" disabled={busy || !totals || !!splitError} onClick={submit}>
        {busy && <Spinner />} {t('bill.continue')} {totals && <span className="tabular">· {baht(totals.total)}</span>}
      </button>
      <DemoBanner />
    </div>
  );
}

function Totals({ totals }: { totals: Pick<BillTotals, 'subtotal' | 'discount' | 'tip' | 'total' | 'vatIncluded'> }) {
  const { t } = useLang();
  return (
    <section className="card space-y-1.5 p-4 text-sm">
      <div className="flex justify-between"><span>{t('common.subtotal')}</span><span className="tabular">{baht(totals.subtotal)}</span></div>
      {totals.discount > 0 && <div className="flex justify-between text-leaf"><span>{t('bill.discount')}</span><span className="tabular">−{baht(totals.discount)}</span></div>}
      {totals.tip > 0 && <div className="flex justify-between"><span>{t('bill.tip')}</span><span className="tabular">{baht(totals.tip)}</span></div>}
      <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><span>{t('common.total')}</span><span className="tabular">{baht(totals.total)}</span></div>
      <p className="text-right text-xs text-muted">{t('bill.vat')} ({baht(totals.vatIncluded)})</p>
    </section>
  );
}

function PartsView({ onChange }: { onChange: () => void }) {
  const { t } = useLang();
  const { view } = useCustomer();
  const bill = view.bill!;
  const [paying, setPaying] = useState<BillPart | null>(null);
  const anyPaid = bill.parts.some((p) => p.status === 'paid');
  const vat = Math.round(((bill.total - bill.tip) * 7) / 107);
  // Close the payment sheet if someone else at the table paid this share
  const live = paying && bill.parts.find((p) => p.id === paying.id);
  useEffect(() => { if (live && live.status === 'paid') setPaying(null); }, [live]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">{t('pay.title')}</h1>
        {!anyPaid && <button className="btn btn-ghost py-2 text-sm" onClick={onChange}><Pencil className="size-3.5" aria-hidden /> {t('bill.change')}</button>}
      </div>
      <Totals totals={{ ...bill, vatIncluded: vat }} />
      {bill.parts.length > 1 && <p className="text-center text-xs text-muted"><Smartphone className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />{t('bill.shared')}</p>}
      <ul className="space-y-3">
        {bill.parts.map((p) => (
          <li key={p.id} className={cx('card flex items-center gap-3 p-4', p.status === 'paid' && 'bg-leaf-soft/60')}>
            <span className={cx('grid size-11 place-items-center rounded-full text-lg font-bold', p.status === 'paid' ? 'bg-leaf text-white' : 'bg-sand')}>
              {p.status === 'paid' ? <Check className="size-4" aria-hidden /> : bill.parts.length > 1 ? `P${p.idx + 1}` : '฿'}
            </span>
            <div className="flex-1">
              <p className="font-bold">{bill.parts.length > 1 ? `${t('bill.person')} ${p.idx + 1}` : t('bill.toPay')}</p>
              <p className="text-xs text-muted">{p.status === 'paid' ? `${t('bill.paid')} · ${p.method === 'card' ? `Card •••• ${p.cardLast4}` : 'PromptPay'}` : t('bill.toPay')}</p>
            </div>
            <span className="text-lg font-bold tabular">{baht(p.amount)}</span>
            {p.status === 'pending' && <button className="btn btn-primary px-5 py-2.5" onClick={() => setPaying(p)}>{t('bill.pay')}</button>}
          </li>
        ))}
      </ul>
      <DemoBanner />
      <PaymentSheet part={paying} onClose={() => setPaying(null)} />
    </div>
  );
}

function PaidView() {
  const { t } = useLang();
  const { view } = useCustomer();
  return (
    <div className="py-6 text-center">
      <div className="mx-auto grid size-24 place-items-center rounded-full border-[6px] border-white bg-leaf text-white shadow-lift animate-pop"><Check className="size-11" strokeWidth={2.5} aria-hidden /></div>
      <h1 className="mt-5 font-display text-3xl font-semibold">{t('bill.allPaid')}</h1>
      <p className="mt-1 text-muted">{t('bill.allPaidSub')}</p>
      {view.bill && <p className="mt-4 font-display text-4xl font-semibold tabular">{baht(view.bill.total)}</p>}
      <div className="mx-auto mt-6 flex max-w-xs flex-col gap-3">
        <Link to={`/receipt/${view.session.id}`} className="btn btn-primary py-4"><Receipt className="size-4.5" aria-hidden /> {t('bill.receipt')}</Link>
        <Link to={`/review/${view.session.id}`} className="btn btn-saffron py-4"><Star className="size-4.5" aria-hidden /> {view.review ? t('review.thanks') : t('bill.review')}</Link>
      </div>
      <p className="mx-auto mt-8 max-w-xs text-sm text-muted">{t('closed.paidSub')}</p>
    </div>
  );
}
