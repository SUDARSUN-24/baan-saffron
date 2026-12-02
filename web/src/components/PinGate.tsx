import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEMO_PINS, type Role } from '../../../shared/config';
import { ApiError, endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { session } from '../lib/storage';
import { cx } from '../lib/format';
import { Logo } from './ui';

interface PinCtx { pin: string; lock: () => void; onAuthError: (e: unknown) => boolean }
const Ctx = createContext<PinCtx | null>(null);
export const usePin = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePin outside PinGate');
  return c;
};

const key = (role: Role) => `bs-pin-${role}`;
export const savePin = (role: Role, pin: string) => session.set(key(role), pin);

/** Simple demo PIN lock. The PIN is checked by the API on every staff request (x-pin header). */
export function PinGate({ role, dark = false, children }: { role: Role; dark?: boolean; children: ReactNode }) {
  const { t } = useLang();
  const [pin, setPin] = useState<string | null>(() => session.get(key(role)) ?? session.get(key('admin')));
  const [entry, setEntry] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const lock = useCallback(() => { session.remove(key(role)); setPin(null); setEntry(''); }, [role]);
  const onAuthError = useCallback((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) { lock(); return true; }
    return false;
  }, [lock]);

  const submit = useCallback(async (value: string) => {
    setBusy(true);
    try {
      await endpoints.auth(role, value);
      savePin(role, value);
      setPin(value);
    } catch {
      setError(true);
      setEntry('');
      setTimeout(() => setError(false), 900);
    } finally { setBusy(false); }
  }, [role]);

  useEffect(() => { if (entry.length === 4) submit(entry); }, [entry, submit]);
  useEffect(() => {
    if (pin) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) setEntry((v) => (v.length < 4 ? v + e.key : v));
      if (e.key === 'Backspace') setEntry((v) => v.slice(0, -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pin]);

  if (pin) return <Ctx.Provider value={{ pin, lock, onAuthError }}>{children}</Ctx.Provider>;

  const name = { kitchen: t('kds.title'), staff: t('staff.title'), admin: 'Owner' }[role];
  return (
    <main className={cx('mesh grain grid min-h-dvh place-items-center p-6', dark ? 'bg-kds-bg text-kds-text' : 'bg-plum-deep text-cream')}>
      <div className="blob top-[-8rem] left-[-6rem] size-96 bg-chili/70" />
      <div className="blob right-[-8rem] bottom-[-8rem] size-[28rem] bg-saffron/50" style={{ animationDelay: '-7s' }} />
      {!dark && <div className="blob top-1/3 left-1/2 size-72 bg-lotus/40" style={{ animationDelay: '-12s' }} />}
      <div className="relative z-10 w-full max-w-xs rounded-[2rem] border border-white/10 bg-white/5 p-6 text-center shadow-2xl backdrop-blur-xl animate-rise">
        <Logo size={56} className="mx-auto" />
        <h1 className="mt-4 font-display text-3xl font-semibold">{name}</h1>
        <p className="mt-1 text-sm text-cream/60">{t('pin.title')}</p>
        <div className={cx('my-6 flex justify-center gap-3', error && 'animate-[pop_.3s]')} aria-live="polite">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cx('size-4 rounded-full border-2 transition', error ? 'border-chili bg-chili' : entry.length > i ? 'scale-110 border-saffron bg-saffron shadow-[0_0_12px_rgba(232,163,61,.8)]' : 'border-cream/30')} />
          ))}
        </div>
        {error && <p className="-mt-3 mb-3 text-sm font-semibold text-chili">{t('pin.wrong')}</p>}
        <div className="grid grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((d, i) =>
            d === '' ? <span key={i} /> : (
              <button
                key={i}
                disabled={busy}
                onClick={() => setEntry((v) => (d === '⌫' ? v.slice(0, -1) : v.length < 4 ? v + d : v))}
                className="h-16 rounded-2xl border border-white/10 bg-white/10 text-2xl font-bold text-cream transition hover:bg-white/20 active:scale-90"
                aria-label={d === '⌫' ? 'Delete' : d}
              >{d}</button>
            ))}
        </div>
        <button onClick={() => setEntry(DEMO_PINS[role])} className="mt-6 text-sm font-semibold text-turmeric underline decoration-dotted underline-offset-4">
          {t('pin.demo')}: <span className="tabular">{DEMO_PINS[role]}</span>
        </button>
      </div>
    </main>
  );
}
