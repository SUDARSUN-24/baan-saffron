import { useState } from 'react';
import { ApiError, endpoints } from '../../lib/api';
import { cart, type PricedCartLine } from '../../lib/cart';
import { useLang } from '../../lib/i18n';
import { baht, cx } from '../../lib/format';
import { resolveOptions } from '../../../../shared/pricing';
import { Empty, FoodArt, Sheet, Spinner, useToast } from '../../components/ui';
import { useCustomer } from './CustomerApp';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Flame, ShoppingBasket } from 'lucide-react';

export default function CartSheet({ open, onClose, priced }: { open: boolean; onClose: () => void; priced: PricedCartLine[] }) {
  const { t, L } = useLang();
  const { tableId, view, refresh, setTab } = useCustomer();
  const toast = useToast();
  const qc = useQueryClient();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const problems = priced.filter((l) => l.problem);
  const total = priced.reduce((s, l) => s + l.total, 0);

  const send = async () => {
    setBusy(true);
    try {
      const r = await endpoints.placeOrder(view.session.id, priced.map((l) => ({ itemId: l.itemId, qty: l.qty, options: l.options, note: l.note })), note.trim() || undefined);
      cart.clear(tableId);
      setNote('');
      toast(`${t('cart.sent')} #${r.order.number} · ${t('cart.points', { n: r.pointsEarned })}`);
      refresh();
      onClose();
      setTab('orders');
    } catch (e) {
      if (e instanceof ApiError && e.code === 'unavailable') {
        void qc.invalidateQueries({ queryKey: ['menu'] }); // sold-out lines get flagged below
        toast(e.message, 'error');
      } else {
        toast(e instanceof Error ? e.message : 'Error', 'error');
        refresh();
      }
    } finally { setBusy(false); }
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('cart.title')}>
      {!priced.length ? (
        <Empty icon={<ShoppingBasket />} title={t('cart.empty')} sub={t('cart.emptySub')} />
      ) : (
        <>
          <ul className="divide-y divide-line">
            {priced.map((l) => {
              const opts = l.item && !l.problem ? resolveOptions(l.item, l.options) : [];
              return (
                <li key={l.key} className={cx('flex gap-3 py-3', l.problem && 'rounded-xl bg-chili/5')}>
                  {l.item && <FoodArt item={l.item} size="sm" className={cx('size-14 rounded-xl', l.problem && 'grayscale')} />}
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-tight">{l.item ? L(l.item.name) : l.itemId}</p>
                    {opts.length > 0 && <p className="text-xs text-muted">{opts.map((o) => L(o.name)).join(' · ')}</p>}
                    {l.note && <p className="text-xs text-cocoa italic">“{l.note}”</p>}
                    {l.problem && <p className="mt-1 flex items-center gap-1 text-xs font-bold text-chili"><AlertTriangle className="size-3.5" aria-hidden />{t('cart.soldOut')}</p>}
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-full bg-sand">
                        <button className="grid size-8 place-items-center font-bold" aria-label="Less" onClick={() => cart.setQty(tableId, l.key, l.qty - 1)}>−</button>
                        <span className="w-6 text-center text-sm font-bold tabular">{l.qty}</span>
                        <button className="grid size-8 place-items-center font-bold" aria-label="More" disabled={!!l.problem} onClick={() => cart.setQty(tableId, l.key, l.qty + 1)}>+</button>
                      </div>
                      <span className={cx('font-bold tabular', l.problem && 'text-muted line-through')}>{baht(l.total)}</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {problems.length > 0 && (
            <button className="btn btn-ghost mt-2 w-full text-chili" onClick={() => cart.remove(tableId, problems.map((p) => p.key))}>
              Remove {problems.length} unavailable {problems.length === 1 ? t('common.item') : t('common.items')}
            </button>
          )}
          <label className="mt-4 block">
            <span className="mb-1.5 block text-sm font-semibold text-cocoa">{t('cart.orderNote')}</span>
            <input className="input" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
          </label>
          <p className="mt-3 text-xs text-muted">ⓘ {t('cart.onlyYou')}</p>
          <div className="sticky bottom-0 -mx-5 mt-4 border-t border-line bg-paper px-5 pt-4">
            <div className="mb-3 flex justify-between text-lg font-bold"><span>{t('common.subtotal')}</span><span className="tabular">{baht(total)}</span></div>
            <button className="btn btn-primary w-full py-4 text-base" disabled={busy || problems.length > 0 || view.session.status !== 'open'} onClick={send}>
              {busy ? <><Spinner /> {t('cart.sending')}</> : <><Flame className="size-5" aria-hidden />{t('cart.send')}</>}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
