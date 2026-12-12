import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import QRCode from 'qrcode';
import { FlaskConical, Flame, X } from 'lucide-react';
import { useLang } from '../lib/i18n';
import type { LiveMode } from '../lib/realtime';
import { cx } from '../lib/format';
import type { MenuItem } from '../lib/types-extra';

export function Logo({ size = 36, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#B4432F" />
      <g fill="#F6C453">
        <path d="M32 12c6 7 6 17 0 24-6-7-6-17 0-24z" />
        <path d="M14 30c9-1 17 4 18 12-9 1-17-4-18-12z" />
        <path d="M50 30c-9-1-17 4-18 12 9 1 17-4 18-12z" />
      </g>
      <path d="M32 40v12" stroke="#FBF4E8" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ dark = false }: { dark?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Logo size={34} />
      <span className="leading-none">
        <span className={cx('block font-display text-[1.35rem] font-semibold', dark ? 'text-kds-text' : 'text-ink')}>Baan Saffron</span>
        <span className={cx('block text-[0.68rem] font-semibold tracking-[0.18em] uppercase', dark ? 'text-kds-dim' : 'text-muted')}>บ้านแซฟฟรอน</span>
      </span>
    </span>
  );
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? (255 - c) * amt : c * amt))));
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

/** Generated dish illustration: warm gradient, a plate and the dish emoji. No photos needed. */
export function FoodArt({ item, size = 'md', className = '' }: { item: Pick<MenuItem, 'emoji' | 'color'>; size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const emoji = { sm: 'text-2xl', md: 'text-[2.6rem]', lg: 'text-6xl', xl: 'text-8xl' }[size];
  return (
    <div
      className={cx('relative isolate grid shrink-0 place-items-center overflow-hidden', className)}
      style={{ background: `radial-gradient(120% 90% at 25% 15%, ${shade(item.color, 0.55)} 0%, ${item.color} 55%, ${shade(item.color, -0.25)} 100%)` }}
      aria-hidden="true"
    >
      <div className="absolute inset-0 opacity-25" style={{ backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,.5) 0 2px, transparent 2px 14px)' }} />
      <div className="absolute inset-[16%] rounded-full bg-white/45 shadow-[inset_0_-6px_12px_rgba(0,0,0,.12),0_6px_14px_rgba(0,0,0,.15)]" />
      <div className="absolute inset-[24%] rounded-full border border-white/60" />
      <span className={cx('relative drop-shadow-[0_4px_6px_rgba(0,0,0,.25)]', emoji)}>{item.emoji}</span>
    </div>
  );
}

export function LangToggle({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div role="group" aria-label="Language" className={cx('flex rounded-full p-1 text-sm font-bold', dark ? 'border border-kds-line' : 'bg-sand')}>
      {(['en', 'th'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={cx('min-h-9 rounded-full px-3 py-1.5 transition', lang === l ? (dark ? 'bg-kds-text text-kds-bg' : 'bg-ink text-cream') : dark ? 'text-kds-dim' : 'text-cocoa')}
        >
          {l === 'en' ? 'EN' : 'ไทย'}
        </button>
      ))}
    </div>
  );
}

export function LiveBadge({ mode, dark = false }: { mode: LiveMode; dark?: boolean }) {
  const { t } = useLang();
  const label = mode === 'websocket' ? t('common.live') : mode === 'polling' ? t('common.polling') : t('common.connecting');
  const color = mode === 'websocket' ? 'bg-emerald-500' : mode === 'polling' ? 'bg-amber-500' : 'bg-gray-400';
  return (
    <span title={mode === 'websocket' ? 'WebSocket via Durable Object' : mode === 'polling' ? 'Polling fallback' : ''}
      className={cx('inline-flex items-center gap-1.5 text-xs font-semibold', dark ? 'text-kds-dim' : 'text-muted')}>
      <span className="relative flex size-2">
        {mode === 'websocket' && <span className={cx('absolute inline-flex size-full animate-ping rounded-full opacity-60', color)} />}
        <span className={cx('relative inline-flex size-2 rounded-full', color)} />
      </span>
      {label}
    </span>
  );
}

export function DemoBanner() {
  const { t } = useLang();
  return (
    <div className="flex items-center justify-center gap-2 rounded-full border border-dashed border-chili/50 bg-chili/5 px-3 py-1.5 text-xs font-bold text-chili">
      <FlaskConical className="size-3.5" aria-hidden /> {t('app.demo')}
    </div>
  );
}

/** Bottom sheet on phones, centered dialog on larger screens. */
export function Sheet({ open, onClose, children, title, wide = false, dark = false }: { open: boolean; onClose: () => void; children: ReactNode; title?: ReactNode; wide?: boolean; dark?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <button aria-label="Close" className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        className={cx(
          'relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[1.75rem] shadow-lift outline-none animate-rise sm:rounded-[1.75rem]',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-md',
          dark ? 'bg-kds-card text-kds-text' : 'bg-paper',
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 pt-3 pb-2" style={{ background: 'inherit' }}>
          <div className="mx-auto h-1.5 w-10 rounded-full bg-line sm:hidden" />
        </div>
        {title && <div className="px-5 pb-1 font-display text-2xl font-semibold">{title}</div>}
        <button onClick={onClose} aria-label="Close" className={cx('absolute top-3 right-3 z-20 grid size-9 place-items-center rounded-full', dark ? 'bg-kds-line' : 'bg-sand text-cocoa')}><X className="size-5" aria-hidden /></button>
        <div className="px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  );
}

// ── Toasts ────────────────────────────────────────────────────────────────
type Toast = { id: number; text: string; tone: 'ok' | 'error' | 'info' };
const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={cx('pointer-events-auto max-w-sm rounded-2xl px-4 py-3 text-sm font-semibold shadow-lift animate-pop',
            t.tone === 'error' ? 'bg-chili text-white' : t.tone === 'info' ? 'bg-ink text-cream' : 'bg-leaf text-white')}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function QR({ value, size = 220, className = '', dark = '#2A1A12' }: { value: string; size?: number; className?: string; dark?: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(value, { width: size * 2, margin: 1, color: { dark, light: '#FFFFFF' }, errorCorrectionLevel: 'M' })
      .then((u) => alive && setSrc(u)).catch(() => {});
    return () => { alive = false; };
  }, [value, size, dark]);
  return src ? <img src={src} width={size} height={size} alt={`QR code for ${value}`} className={className} /> : <div style={{ width: size, height: size }} className={cx('animate-pulse rounded-xl bg-sand', className)} />;
}

export function Spinner({ className = '' }: { className?: string }) {
  return <span className={cx('inline-block size-5 animate-spin rounded-full border-2 border-current border-t-transparent', className)} role="status" aria-label="Loading" />;
}

export function Empty({ icon, title, sub, children }: { icon: ReactNode; title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-20 place-items-center rounded-full bg-sand text-saffron-deep [&>svg]:size-9" aria-hidden>{icon}</div>
      <p className="font-display text-xl font-semibold">{title}</p>
      {sub && <p className="mt-1 max-w-xs text-sm text-muted">{sub}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function Spicy({ level, className = '' }: { level: number; className?: string }) {
  if (!level) return null;
  // One small chili-red flame per level
  return (
    <span className={cx('inline-flex items-center align-[-0.1em] text-chili', className)} title={`Spicy ${level}/3`} role="img" aria-label={`Spicy ${level} of 3`}>
      {Array.from({ length: level }, (_, n) => <Flame key={n} className="-mx-px size-3.5 fill-chili/25" strokeWidth={2.25} aria-hidden />)}
    </span>
  );
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = useCallback(async (text: string) => {
    try { await navigator.clipboard.writeText(text); } catch {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ } ta.remove();
    }
    setCopied(text);
    setTimeout(() => setCopied(null), 1600);
  }, []);
  return { copied, copy };
}

// ── Motion helpers ──────────────────────────────────────────────────────────
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Fades and lifts its child into view the first time it scrolls on screen. */
export function Reveal({ children, delay = 0, className = '', as: Tag = 'div' }: { children: ReactNode; delay?: number; className?: string; as?: 'div' | 'section' | 'li' }) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect(); } }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref as never} data-reveal data-in={inView ? 'true' : 'false'} className={className} style={{ ['--d' as string]: `${delay}ms` }}>
      {children}
    </Tag>
  );
}

/** Counts up to `value` once (ease-out), then follows later changes. */
export function CountUp({ value, format = (n: number) => Math.round(n).toLocaleString('en-US'), ms = 1100 }: { value: number; format?: (n: number) => string; ms?: number }) {
  const [shown, setShown] = useState(() => (reduceMotion() ? value : 0));
  const from = useRef(0);
  useEffect(() => {
    if (reduceMotion()) { setShown(value); return; }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      const eased = 1 - (1 - p) ** 3;
      setShown(a + (value - a) * eased);
      if (p < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <>{format(shown)}</>;
}

/** Three soft wisps of steam rising from a hot dish. */
export function Steam({ className = '' }: { className?: string }) {
  return (
    <div className={cx('steam', className)} aria-hidden>
      <span style={{ left: '40%', animationDelay: '0s' }} />
      <span style={{ left: '50%', animationDelay: '.9s' }} />
      <span style={{ left: '60%', animationDelay: '1.7s' }} />
    </div>
  );
}
