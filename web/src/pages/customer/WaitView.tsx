import { lazy, Suspense, useState } from 'react';
import { REDEEM_POINTS, REDEEM_VALUE, WIFI } from '../../../../shared/config';
import { endpoints } from '../../lib/api';
import { useLang } from '../../lib/i18n';
import { cx } from '../../lib/format';
import { Sheet, Spinner, useCopy, useToast } from '../../components/ui';
import { useCustomer } from './CustomerApp';
import { SpinWheel } from './SpinWheel';
import { Award, Brain, Check, Copy, Gamepad2, Gift, Grid3x3, Lock, RotateCw, Wifi } from 'lucide-react';

const MemoryGame = lazy(() => import('../games/MemoryGame'));
const TicTacToe = lazy(() => import('../games/TicTacToe'));

export default function WaitView() {
  const { t, L } = useLang();
  const { view, refresh } = useCustomer();
  const { copied, copy } = useCopy();
  const toast = useToast();
  const [game, setGame] = useState<'memory' | 'ttt' | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const { session, coupons, orders } = view;
  const canSpin = session.status === 'open' && !session.spun && orders.length > 0;
  const progress = Math.min(1, session.points / REDEEM_POINTS);

  const redeem = async () => {
    setRedeeming(true);
    try { await endpoints.redeem(session.id); toast(`${t('wait.youWon')}: ฿${REDEEM_VALUE}`); refresh(); }
    catch (e) { toast(e instanceof Error ? e.message : 'Error', 'error'); }
    finally { setRedeeming(false); }
  };

  return (
    <div className="space-y-4">
      {/* Wi-Fi */}
      <section className="relative overflow-hidden rounded-[1.6rem] bg-ink p-5 text-cream shadow-lift">
        <Wifi className="absolute -top-4 -right-4 size-32 opacity-10" aria-hidden />
        <p className="text-xs font-bold tracking-[0.2em] text-turmeric uppercase">{t('wait.wifi')}</p>
        <div className="mt-3 grid gap-2">
          {[[t('wait.network'), WIFI.ssid], [t('wait.password'), WIFI.password]].map(([label, value]) => (
            <button key={label} onClick={() => copy(value)} className="flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3 text-left transition hover:bg-white/15 active:scale-[0.99]">
              <span>
                <span className="block text-[0.7rem] font-semibold opacity-70">{label}</span>
                <span className="font-mono text-base font-bold">{value}</span>
              </span>
              <span className="text-xs font-bold text-turmeric"><span className="inline-flex items-center gap-1">{copied === value ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}{copied === value ? t('common.copied') : t('wait.tapCopy')}</span></span>
            </button>
          ))}
        </div>
      </section>

      {/* Points */}
      <section className="card p-5">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Award className="size-5 text-chili" aria-hidden />{t('wait.rewards')}</h2>
            <p className="text-xs text-muted">{t('wait.pointsSub')}</p>
          </div>
          <p className="font-display text-4xl font-semibold text-saffron-deep tabular">{session.points}</p>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-sand">
          <div className="h-full rounded-full bg-gradient-to-r from-saffron to-chili transition-all duration-700" style={{ width: `${progress * 100}%` }} />
        </div>
        <button className="btn btn-saffron mt-3 w-full" disabled={session.points < REDEEM_POINTS || redeeming || session.status !== 'open'} onClick={redeem}>
          {redeeming && <Spinner />}
          {session.points >= REDEEM_POINTS ? t('wait.redeem', { p: REDEEM_POINTS, v: REDEEM_VALUE }) : t('wait.needMore', { n: REDEEM_POINTS - session.points, v: REDEEM_VALUE })}
        </button>
      </section>

      {/* Spin */}
      <section className="card p-5">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><RotateCw className="size-5 text-chili" aria-hidden />{t('wait.spin')}</h2>
        <p className="mb-4 text-xs text-muted">{t('wait.spinSub')}</p>
        <SpinWheel sessionId={session.id} disabled={!canSpin} onDone={refresh} />
        {!canSpin && !session.spun && <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-sm font-semibold text-muted"><Lock className="size-4" aria-hidden />{t('wait.spinLocked')}</p>}
        {session.spun && <p className="mt-3 text-center text-sm font-semibold text-muted">{t('wait.spinDone')}</p>}
      </section>

      {coupons.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold"><Gift className="size-5 text-chili" aria-hidden />{t('wait.coupons')}</h2>
          <ul className="space-y-2">
            {coupons.map((c) => (
              <li key={c.id} className={cx('flex items-center justify-between rounded-2xl border-2 border-dashed px-4 py-3', c.used ? 'border-line opacity-60' : 'border-saffron bg-saffron/10')}>
                <span className="font-bold">{L(c.label)}</span>
                <span className="text-xs font-semibold text-muted">{c.used ? t('wait.couponUsed') : t('wait.couponReady')}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Games */}
      <section>
        <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold"><Gamepad2 className="size-5 text-chili" aria-hidden />{t('wait.games')}</h2>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => setGame('memory')} className="card p-4 text-left transition active:scale-[0.98]">
            <span className="grid size-11 place-items-center rounded-xl bg-saffron/20 text-saffron-deep" aria-hidden><Brain className="size-6" /></span>
            <p className="mt-2 font-bold">{t('wait.memory')}</p>
            <p className="text-xs text-muted">{t('wait.memorySub')}</p>
          </button>
          <button onClick={() => setGame('ttt')} className="card p-4 text-left transition active:scale-[0.98]">
            <span className="grid size-11 place-items-center rounded-xl bg-chili/10 text-chili" aria-hidden><Grid3x3 className="size-6" /></span>
            <p className="mt-2 font-bold">{t('wait.ttt')}</p>
            <p className="text-xs text-muted">{t('wait.tttSub')}</p>
          </button>
        </div>
      </section>

      <Sheet open={!!game} onClose={() => setGame(null)} title={game === 'memory' ? t('wait.memory') : t('wait.ttt')}>
        <Suspense fallback={<div className="grid place-items-center py-10"><Spinner /></div>}>
          {game === 'memory' && <MemoryGame />}
          {game === 'ttt' && <TicTacToe />}
        </Suspense>
      </Sheet>
    </div>
  );
}
