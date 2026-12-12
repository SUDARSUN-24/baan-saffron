import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { TABLE_IDS } from '../../../../shared/config';
import type { CallReason, MenuResponse, SessionView } from '../../lib/types-extra';
import { ApiError, endpoints } from '../../lib/api';
import { useLang, type TKey } from '../../lib/i18n';
import { useLive, type LiveMode } from '../../lib/realtime';
import { useCart, priceCart } from '../../lib/cart';
import { baht, cx } from '../../lib/format';
import { storage } from '../../lib/storage';
import { DemoBanner, Empty, LangToggle, LiveBadge, Logo, Sheet, Spinner, useToast } from '../../components/ui';
import MenuView from './MenuView';
import CartSheet from './CartSheet';
import OrdersView from './OrdersView';
import WaitView from './WaitView';
import BillView from './BillView';
import { Armchair, Bell, BookOpen, ConciergeBell, Dices, Droplet, Hand, HeartHandshake, Receipt, Utensils, WifiOff, type LucideIcon } from 'lucide-react';

type Tab = 'menu' | 'orders' | 'wait' | 'bill';

interface Ctx {
  tableId: string;
  view: SessionView;
  menu: MenuResponse | undefined;
  refresh: () => void;
  setTab: (t: Tab) => void;
  openCart: () => void;
}
const CustomerCtx = createContext<Ctx | null>(null);
export const useCustomer = () => {
  const c = useContext(CustomerCtx);
  if (!c) throw new Error('useCustomer outside CustomerApp');
  return c;
};

export default function CustomerApp() {
  const { tableId: raw = '' } = useParams();
  const tableId = raw.toUpperCase();
  const valid = (TABLE_IDS as readonly string[]).includes(tableId);
  const { t } = useLang();
  const qc = useQueryClient();
  const [sid, setSid] = useState<string | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  // Scanning the QR joins (or opens) this table's live session. Later refreshes read it by id.
  const open = useCallback(async () => {
    setOpenError(null);
    try {
      const v = await endpoints.openTable(tableId);
      qc.setQueryData(['session', v.session.id], v);
      setSid(v.session.id);
      storage.set(`bs-session-${tableId}`, v.session.id);
    } catch (e) {
      setOpenError(e instanceof Error ? e.message : String(e));
    }
  }, [tableId, qc]);
  useEffect(() => { if (valid) void open(); }, [valid, open]);

  const menu = useQuery({ queryKey: ['menu'], queryFn: endpoints.menu, enabled: valid });
  const session = useQuery({
    queryKey: ['session', sid],
    queryFn: () => endpoints.session(sid!),
    enabled: !!sid,
  });
  useEffect(() => {
    if (session.error instanceof ApiError && session.error.status === 404) { setSid(null); void open(); } // demo was reset
  }, [session.error, open]);

  const refresh = useCallback(() => { void qc.invalidateQueries({ queryKey: ['session', sid] }); }, [qc, sid]);
  const mode = useLive([`table:${tableId}`], (e) => {
    if (e.type === 'menu.updated' || e.type === 'demo.reset' || e.type === 'poll' || e.type === 'reconnected') void qc.invalidateQueries({ queryKey: ['menu'] });
    refresh();
  }, valid && !!sid);

  if (!valid) {
    return (
      <div className="paper grid min-h-dvh place-items-center">
        <Empty icon={<Armchair />} title="We can’t find that table" sub="Scan the QR code on your table again, or pick a table from the demo page.">
          <Link to="/" className="btn btn-primary">Demo home</Link>
        </Empty>
      </div>
    );
  }
  if (openError && !session.data) {
    return (
      <div className="paper grid min-h-dvh place-items-center">
        <Empty icon={<WifiOff />} title="Can’t reach the restaurant" sub={openError}><button className="btn btn-primary" onClick={open}>{t('common.retry')}</button></Empty>
      </div>
    );
  }
  if (!session.data) return <div className="paper grid min-h-dvh place-items-center text-saffron-deep"><Spinner className="size-8" /></div>;

  return <Shell tableId={tableId} view={session.data} menu={menu.data} refresh={refresh} mode={mode} reopen={open} />;
}

function Shell({ tableId, view, menu, refresh, mode, reopen }: { tableId: string; view: SessionView; menu?: MenuResponse; refresh: () => void; mode: LiveMode; reopen: () => void }) {
  const { t } = useLang();
  const [tab, setTabState] = useState<Tab>(() => (storage.get(`bs-tab-${tableId}`) as Tab) || 'menu');
  const setTab = useCallback((v: Tab) => { setTabState(v); storage.set(`bs-tab-${tableId}`, v); window.scrollTo({ top: 0 }); }, [tableId]);
  const [cartOpen, setCartOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const lines = useCart(tableId);
  const priced = useMemo(() => priceCart(lines, menu?.items), [lines, menu]);
  const cartCount = priced.reduce((s, l) => s + l.qty, 0);
  const cartTotal = priced.reduce((s, l) => s + l.total, 0);
  const active = view.orders.filter((o) => o.status !== 'served' && o.status !== 'cancelled').length;
  const status = view.session.status;

  // Paid sessions land on the bill tab (thank-you + receipt)
  useEffect(() => { if (status === 'paid') setTabState('bill'); }, [status]);

  if (status === 'closed') {
    return (
      <div className="paper grid min-h-dvh place-items-center">
        <Empty icon={<HeartHandshake />} title={t('closed.title')} sub={t('closed.sub')}>
          <div className="flex flex-col items-center gap-3">
            <button className="btn btn-primary" onClick={reopen}>{t('closed.new')}</button>
            {view.bill?.status === 'paid' && <Link className="text-sm font-semibold text-cocoa underline" to={`/receipt/${view.session.id}`}>{t('bill.receipt')}</Link>}
          </div>
        </Empty>
      </div>
    );
  }

  const ctx: Ctx = { tableId, view, menu, refresh, setTab, openCart: () => setCartOpen(true) };
  const tabs: { id: Tab; icon: LucideIcon; label: TKey; badge?: number }[] = [
    { id: 'menu', icon: BookOpen, label: 'nav.menu' },
    { id: 'orders', icon: Bell, label: 'nav.orders', badge: active },
    { id: 'wait', icon: Dices, label: 'nav.wait' },
    { id: 'bill', icon: Receipt, label: 'nav.bill' },
  ];

  return (
    <CustomerCtx.Provider value={ctx}>
      <div className="paper min-h-dvh">
        <div className="mx-auto min-h-dvh max-w-md bg-cream/60 pb-36 shadow-[0_0_0_1px_var(--color-line)] sm:my-0">
          <header className="sticky top-0 z-30 bg-cream/80 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-xl after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-gradient-to-r after:from-saffron after:via-chili after:to-lotus after:opacity-70">
            <div className="flex items-center gap-2 min-[360px]:gap-3">
              <Link to="/" aria-label="Demo home"><Logo size={36} /></Link>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate font-display text-lg font-semibold">Baan Saffron</p>
                <LiveBadge mode={mode} />
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-gradient-to-br from-plum to-[#5a2146] px-3 py-1.5 text-sm font-bold text-cream shadow-[0_6px_14px_-8px_rgba(43,19,49,.9)]">{t('common.table')} {tableId.slice(1)}</span>
              <LangToggle />
            </div>
          </header>

          <main key={tab} className="px-4 pt-4 animate-[fade-up_.4s_ease-out]">
            {tab === 'menu' && <MenuView />}
            {tab === 'orders' && <OrdersView />}
            {tab === 'wait' && <WaitView />}
            {tab === 'bill' && <BillView />}
          </main>

          {/* Bottom bar: the call/cart row sits on its own strip above the tabs, so it never covers the menu */}
          <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-line/60 bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
          <div className={cx('flex items-center justify-between gap-3 px-4 pt-2.5', status !== 'open' && 'hidden')}>
            {status === 'open' && (
              <button onClick={() => setCallOpen(true)} className="btn bg-cream px-4 py-3 text-sm text-ink ring-1 ring-line hover:bg-sand" aria-label={t('call.title')}>
                <ConciergeBell aria-hidden className={cx('size-4 text-chili', view.calls.some((c) => c.status === 'open') && 'animate-[bump_1s_ease-in-out_infinite]')} />
                {view.calls.some((c) => c.status !== 'resolved') ? (view.calls.some((c) => c.status === 'ack') ? t('call.ack') : t('call.pending')) : t('call.title')}
              </button>
            )}
            {cartCount > 0 && status === 'open' && (
              <button key={cartCount} onClick={() => setCartOpen(true)} className="btn btn-primary flex-1 justify-between py-3.5 shadow-lift animate-bump">
                <span className="grid size-7 place-items-center rounded-full bg-white/20 text-sm tabular">{cartCount}</span>
                <span>{t('cart.view')}</span>
                <span className="tabular">{baht(cartTotal)}</span>
              </button>
            )}
          </div>

          <nav className="px-2">
            <div className="relative grid grid-cols-4">
              <span aria-hidden className="absolute top-1.5 bottom-1.5 left-0 w-1/4 transition-transform duration-500 ease-[cubic-bezier(.3,1.4,.5,1)]"
                style={{ transform: `translateX(${tabs.findIndex((x) => x.id === tab) * 100}%)` }}>
                <span className="mx-auto block h-full w-[86%] rounded-2xl bg-gradient-to-br from-saffron/25 via-chili/15 to-lotus/20 ring-1 ring-chili/15" />
              </span>
              {tabs.map((x) => (
                <button key={x.id} onClick={() => setTab(x.id)} aria-current={tab === x.id ? 'page' : undefined}
                  className={cx('relative z-10 flex flex-col items-center gap-0.5 py-2.5 text-[0.7rem] font-bold transition', tab === x.id ? 'text-chili' : 'text-muted')}>
                  <x.icon className={cx('size-5 transition duration-300', tab === x.id ? '-translate-y-0.5 scale-110' : '')} strokeWidth={tab === x.id ? 2.4 : 2} aria-hidden />
                  {t(x.label)}
                  {!!x.badge && <span className="absolute top-1.5 left-[calc(50%+0.4rem)] grid min-w-5 place-items-center rounded-full bg-chili px-1 text-[0.65rem] text-white tabular">{x.badge}</span>}
                </button>
              ))}
            </div>
          </nav>
          </div>
        </div>
      </div>
      <CartSheet open={cartOpen} onClose={() => setCartOpen(false)} priced={priced} />
      <CallWaiterSheet open={callOpen} onClose={() => setCallOpen(false)} />
    </CustomerCtx.Provider>
  );
}

function CallWaiterSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLang();
  const { view, refresh } = useCustomer();
  const toast = useToast();
  const [busy, setBusy] = useState<CallReason | null>(null);
  const reasons: { id: CallReason; icon: LucideIcon; label: TKey }[] = [
    { id: 'water', icon: Droplet, label: 'call.water' },
    { id: 'cutlery', icon: Utensils, label: 'call.cutlery' },
    { id: 'help', icon: Hand, label: 'call.help' },
    { id: 'bill', icon: Receipt, label: 'call.bill' },
  ];
  const send = async (reason: CallReason) => {
    setBusy(reason);
    try {
      const r = await endpoints.callWaiter(view.session.id, reason);
      toast(r.duplicate ? t('call.already') : t('call.sent'), r.duplicate ? 'info' : 'ok');
      refresh();
      onClose();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Error', 'error');
    } finally { setBusy(null); }
  };
  const pending = new Map(view.calls.map((c) => [c.reason, c.status]));
  return (
    <Sheet open={open} onClose={onClose} title={t('call.title')}>
      <p className="mb-4 text-sm text-muted">{t('call.sub')}</p>
      <div className="grid grid-cols-2 gap-3">
        {reasons.map((r) => (
          <button key={r.id} onClick={() => send(r.id)} disabled={!!busy}
            className={cx('card flex flex-col items-center gap-2 py-5 font-bold transition active:scale-95', pending.has(r.id) && 'ring-2 ring-saffron')}>
            <span className="grid size-12 place-items-center rounded-2xl bg-chili/10 text-chili" aria-hidden>{busy === r.id ? <Spinner /> : <r.icon className="size-6" />}</span>
            {t(r.label)}
            {pending.has(r.id) && <span className="text-xs font-semibold text-saffron-deep">{pending.get(r.id) === 'ack' ? t('call.ack') : t('call.pending')}</span>}
          </button>
        ))}
      </div>
      <div className="mt-5"><DemoBanner /></div>
    </Sheet>
  );
}
