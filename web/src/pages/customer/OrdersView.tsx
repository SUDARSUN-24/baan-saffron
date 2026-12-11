import { useLang, type TKey } from '../../lib/i18n';
import { clock, cx, baht } from '../../lib/format';
import type { OrderStatus } from '../../lib/types-extra';
import { Check, ClipboardList, ConciergeBell, CookingPot, Utensils, type LucideProps } from 'lucide-react';
import type { ComponentType } from 'react';
import { Empty } from '../../components/ui';
import { useCustomer } from './CustomerApp';

const STEPS: OrderStatus[] = ['received', 'preparing', 'ready', 'served'];
const ICONS: Record<string, ComponentType<LucideProps>> = { received: ClipboardList, preparing: CookingPot, ready: ConciergeBell, served: Utensils };

export default function OrdersView() {
  const { t, L } = useLang();
  const { view, setTab } = useCustomer();
  const orders = [...view.orders].reverse();

  if (!orders.length) {
    return <Empty icon={CookingPot} title={t('orders.empty')} sub={t('orders.emptySub')}><button className="btn btn-primary" onClick={() => setTab('menu')}>{t('nav.menu')}</button></Empty>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">{t('orders.title')}</h1>
        {view.session.status === 'open' && <button className="btn btn-ghost py-2 text-sm" onClick={() => setTab('menu')}>+ {t('orders.addMore')}</button>}
      </div>
      {orders.map((o) => {
        const step = Math.max(0, STEPS.indexOf(o.status));
        return (
          <article key={o.id} className="card overflow-hidden animate-rise">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <p className="font-bold">{t('orders.order')} #{o.number}</p>
                <p className="text-xs text-muted">{clock(o.createdAt)} · {baht(o.subtotal)}</p>
              </div>
              <span className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold',
                o.status === 'served' ? 'bg-leaf-soft text-leaf' : o.status === 'ready' ? 'bg-saffron text-ink animate-pulse' : 'bg-sand text-cocoa')}>
                {(() => { const I = ICONS[o.status] ?? ClipboardList; return <I className="size-3.5" aria-hidden />; })()} {t(`status.${o.status}` as TKey)}
              </span>
            </div>
            {/* Progress tracker */}
            <ol className="relative flex justify-between px-6 pt-5 pb-3" aria-label="Order progress">
              <div className="absolute top-[2.15rem] right-10 left-10 h-1 rounded-full bg-sand" />
              <div className="absolute top-[2.15rem] left-10 h-1 rounded-full bg-jade-deep transition-all duration-700" style={{ width: `calc((100% - 5rem) * ${step / 3})` }} />
              {STEPS.map((s, i) => (
                <li key={s} className="relative flex w-14 flex-col items-center gap-1.5 text-center" aria-current={i === step ? 'step' : undefined}>
                  <span className={cx('grid size-9 place-items-center rounded-full text-base transition',
                    i < step ? 'bg-jade-deep text-white' : i === step ? 'bg-cobalt text-white ring-4 ring-cobalt/20' : 'bg-sand text-muted')}>
                    {(() => { const I = i < step ? Check : ICONS[s]; return <I className="size-4.5" aria-hidden />; })()}
                  </span>
                  <span className={cx('text-[0.65rem] leading-tight font-bold', i <= step ? 'text-ink' : 'text-muted')}>{t(`status.${s}` as TKey)}</span>
                </li>
              ))}
            </ol>
            {o.status === 'ready' && <p className="mx-4 mb-2 rounded-xl bg-saffron/20 px-3 py-2 text-center text-sm font-bold text-cocoa">{t('orders.readyNote')}</p>}
            <ul className="space-y-2 px-4 pb-4">
              {o.items.map((i) => (
                <li key={i.id} className="flex items-start gap-2 text-sm">
                  <span className="font-bold tabular">{i.qty}×</span>
                  <div className="flex-1">
                    <p className="font-semibold">{L(i.name)}</p>
                    {i.options.length > 0 && <p className="text-xs text-muted">{i.options.map((x) => L(x.name)).join(' · ')}</p>}
                  </div>
                  <span className={cx('mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-bold',
                    i.status === 'served' ? 'bg-leaf-soft text-leaf' : i.status === 'ready' ? 'bg-saffron/30 text-cocoa' : i.status === 'preparing' ? 'bg-chili/10 text-chili' : 'bg-sand text-muted')}>
                    {t(`status.${i.status}` as TKey)}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        );
      })}
    </div>
  );
}
