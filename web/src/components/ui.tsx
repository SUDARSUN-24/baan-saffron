import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import QRCode from 'qrcode';
import { Flame, FlaskConical, X, type LucideProps } from 'lucide-react';
import { useLang } from '../lib/i18n';
import type { LiveMode } from '../lib/realtime';
import { cx } from '../lib/format';
import type { MenuItem } from '../lib/types-extra';

type IconType = ComponentType<LucideProps>;

/** The mark: a four-tier enamel tiffin carrier on its steel frame. */
export function Logo({ size = 36, className = '' }: { size?: number; className?: string }) {
  const tiers = ['#C8322B', '#F2B43C', '#9ED3C1', '#1F3F8F'];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M21 17 C21 5, 43 5, 43 17" fill="none" stroke="#8C949C" strokeWidth="4" strokeLinecap="round" />
      <rect x="11" y="15" width="4" height="44" rx="2" fill="#8C949C" />
      <rect x="49" y="15" width="4" height="44" rx="2" fill="#8C949C" />
      {tiers.map((c, i) => (
        <g key={c}>
          <rect x="14" y={17 + i * 10.5} width="36" height="9" rx="4" fill={c} />
          <rect x="17" y={18.2 + i * 10.5} width="30" height="1.6" rx=".8" fill="#fff" opacity=".45" />
        </g>
      ))}
    </svg>
  );
}

export function Wordmark({ dark = false }: { dark?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Logo size={34} />
      <span className="leading-none">
        <span className={cx('block font-display text-[1.3rem] font-semibold', dark ? 'text-kds-text' : 'text-ink')}>Baan Saffron</span>
        <span className={cx('mt-0.5 block text-[0.72rem] font-medium', dark ? 'text-kds-dim' : 'text-muted')}>บ้านแซฟฟรอน</span>
      </span>
    </span>
  );
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? (255 - c) * amt : c * amt))));
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

/** First Thai consonant of a name (skips leading vowels such as เ แ โ ใ ไ). */
export function monogram(th?: string) {
  if (!th) return '';
  for (const ch of th) {
    const c = ch.codePointAt(0)!;
    if (c >= 0x0e01 && c <= 0x0e2e) return ch;
  }
  return th.slice(0, 1);
}

/**
 * A dish drawn as an enamel plate seen from above: white enamel, a rolled rim in the dish's
 * colour and the first Thai letter of its name as a monogram. No photos and no emoji.
 */
export function FoodArt({ item, size = 'md', className = '' }: {
  item: Pick<MenuItem, 'color'> & { emoji?: string; name?: { en: string; th: string } };
  size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string;
}) {
  const color = /^#[0-9a-f]{6}$/i.test(item.color) ? item.color : '#1F3F8F';
  const letter = monogram(item.name?.th);
  const plate = { sm: 30, md: 36, lg: 38, xl: 40 }[size];
  return (
    <div className={cx('relative isolate grid shrink-0 place-items-center overflow-hidden', className)} style={{ background: shade(color, 0.8) }} aria-hidden="true">
      <svg viewBox="0 0 100 100" className="h-[92%] max-h-full w-auto">
        <defs>
          <radialGradient id={`g${color.slice(1)}`} cx="38%" cy="32%" r="70%">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".75" stopColor="#f4f6f3" />
            <stop offset="1" stopColor="#e4e8e5" />
          </radialGradient>
        </defs>
        <ellipse cx="51" cy="55" rx={plate + 3} ry={plate + 1} fill="rgb(22 34 74 / .14)" />
        <circle cx="50" cy="50" r={plate + 2} fill={`url(#g${color.slice(1)})`} />
        <circle cx="50" cy="50" r={plate - 1} fill="none" stroke={color} strokeWidth="5" />
        <circle cx="50" cy="50" r={plate - 9} fill="none" stroke={color} strokeOpacity=".3" strokeWidth="1.2" />
        <circle cx={50 + (plate - 1) * 0.62} cy={50 - (plate - 1) * 0.78} r="1.8" fill="#16224a" opacity=".7" />
        {letter ? (
          <text x="50" y="51" textAnchor="middle" dominantBaseline="central" fontFamily="Kanit, sans-serif" fontWeight="600"
            fontSize={plate * 0.95} fill={shade(color, -0.42)}>{letter}</text>
        ) : (
          <Flower x={50} y={50} r={plate * 0.42} fill={shade(color, -0.2)} />
        )}
      </svg>
    </div>
  );
}

/** Five-petal printed flower, the motif on enamel ware. */
export function Flower({ x, y, r, fill, centre = '#F2B43C' }: { x: number; y: number; r: number; fill: string; centre?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy={-r * 0.55} rx={r * 0.36} ry={r * 0.55} fill={fill} transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.26} fill={centre} />
    </g>
  );
}

/** The printed band of flowers and leaves under a tier's rim. */
export function FlowerBand({ petal, leaf, centre, className = '' }: { petal: string; leaf: string; centre: string; className?: string }) {
  const id = `fb-${petal.slice(1)}-${leaf.slice(1)}`;
  return (
    <svg className={cx('block h-7 w-full', className)} aria-hidden="true">
      <defs>
        <pattern id={id} width="88" height="28" patternUnits="userSpaceOnUse">
          <path d="M0 14 C 14 4, 30 24, 44 14 S 74 4, 88 14" fill="none" stroke={leaf} strokeWidth="1.6" />
          <ellipse cx="24" cy="9" rx="5" ry="2.4" fill={leaf} transform="rotate(-25 24 9)" />
          <ellipse cx="64" cy="19" rx="5" ry="2.4" fill={leaf} transform="rotate(-25 64 19)" />
          <Flower x={44} y={14} r={9} fill={petal} centre={centre} />
          <Flower x={0} y={14} r={6} fill={petal} centre={centre} />
          <Flower x={88} y={14} r={6} fill={petal} centre={centre} />
        </pattern>
      </defs>
      <rect width="100%" height="28" fill={`url(#${id})`} />
    </svg>
  );
}

export function LangToggle({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div role="group" aria-label="Language" className={cx('flex rounded-full p-0.5 text-xs font-semibold', dark ? 'bg-white/10' : 'bg-sand')}>
      {(['en', 'th'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={cx('rounded-full px-2.5 py-1 transition', lang === l ? (dark ? 'bg-white text-navy' : 'bg-navy text-white') : dark ? 'text-white/75 hover:text-white' : 'text-cocoa hover:text-ink')}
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
    <div className="flex items-center justify-center gap-2 rounded-full border border-dashed border-chili/50 bg-chili/5 px-3 py-1.5 text-xs font-semibold text-chili">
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
      <button aria-label="Close" className="absolute inset-0 bg-navy/45" onClick={onClose} />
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
        {title && <div className="px-5 pb-1 pr-14 font-display text-2xl font-semibold">{title}</div>}
        <button onClick={onClose} aria-label="Close" className={cx('absolute top-3 right-3 z-20 grid size-9 place-items-center rounded-full transition', dark ? 'bg-kds-line' : 'bg-sand text-cocoa hover:bg-line')}>
          <X className="size-4.5" aria-hidden />
        </button>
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
            t.tone === 'error' ? 'bg-chili text-white' : t.tone === 'info' ? 'bg-navy text-white' : 'bg-leaf text-white')}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function QR({ value, size = 220, className = '', dark = '#16224A' }: { value: string; size?: number; className?: string; dark?: string }) {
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
  return <span className={cx('inline-block size-5 animate-spin rounded-full border-2 border-current border-t-transparent', className)} aria-label="Loading" />;
}

export function Empty({ icon: Icon, title, sub, children }: { icon: IconType; title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-16 place-items-center rounded-full border-[5px] border-cobalt bg-enamel text-cobalt shadow-soft">
        <Icon className="size-6" strokeWidth={1.8} aria-hidden />
      </div>
      <p className="font-display text-xl font-semibold">{title}</p>
      {sub && <p className="mt-1 max-w-xs text-sm text-muted">{sub}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function Spicy({ level, className = '' }: { level: number; className?: string }) {
  if (!level) return null;
  return (
    <span className={cx('inline-flex items-center text-chili', className)} title={`Spicy ${level}/3`} aria-label={`Spicy ${level} of 3`} role="img">
      {Array.from({ length: level }, (_, i) => <Flame key={i} className="-mx-[1px] size-3.5" fill="currentColor" strokeWidth={1.5} aria-hidden />)}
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
