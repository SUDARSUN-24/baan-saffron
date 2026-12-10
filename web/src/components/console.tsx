// Small building blocks shared by the staff-only screens (kitchen, floor, owner).
// One button shape, one segmented control and one icon set, so the three screens read as one product.
import type { ComponentType, ReactNode } from 'react';
import type { LucideProps } from 'lucide-react';
import { useLang } from '../lib/i18n';
import { cx } from '../lib/format';

export type Icon = ComponentType<LucideProps>;

/** Two-language text for staff-only screens, kept next to where it is used. */
export function useTx() {
  const { lang } = useLang();
  return (en: string, th: string) => (lang === 'th' ? th : en);
}

/** Segmented control: one choice out of a few. */
export function Segmented<T extends string>({ value, options, onChange, label, dark = false, size = 'md' }: {
  value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void; label: string; dark?: boolean; size?: 'sm' | 'md';
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('inline-flex rounded-lg p-0.5', dark ? 'bg-kds-line/70' : 'bg-con-subtle ring-1 ring-con-line ring-inset')}>
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={cx('rounded-md font-semibold whitespace-nowrap transition-colors', size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
            value === o.id
              ? dark ? 'bg-kds-text text-kds-bg' : 'bg-con-surface text-con-text shadow-[0_1px_2px_rgb(36_27_22/0.12)]'
              : dark ? 'text-kds-dim hover:text-kds-text' : 'text-con-muted hover:text-con-text')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Language switch in the same shape as the other header controls. */
export function ConsoleLang({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useLang();
  return <Segmented dark={dark} size="sm" label="Language" value={lang} onChange={setLang} options={[{ id: 'en', label: 'EN' }, { id: 'th', label: 'ไทย' }]} />;
}

/** Quiet header button: an icon, with a text label from `sm` up (always named for screen readers). */
export function ToolButton({ icon: I, label, onClick, pressed, dark = false, hideLabel = false, tone }: {
  icon: Icon; label: string; onClick: () => void; pressed?: boolean; dark?: boolean; hideLabel?: boolean; tone?: 'on';
}) {
  const on = pressed || tone === 'on';
  return (
    <button onClick={onClick} aria-pressed={pressed} title={label} aria-label={hideLabel ? label : undefined}
      className={cx('inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold transition-colors',
        dark
          ? on ? 'bg-ok/15 text-ok' : 'text-kds-dim hover:bg-kds-line hover:text-kds-text'
          : on ? 'bg-leaf-soft text-leaf' : 'text-con-muted hover:bg-con-subtle hover:text-con-text')}>
      <I className="size-4 shrink-0" aria-hidden />
      {!hideLabel && <span className="hidden sm:inline">{label}</span>}
    </button>
  );
}

/** Thin vertical rule between header groups. */
export function Divider({ dark = false }: { dark?: boolean }) {
  return <span aria-hidden className={cx('hidden h-5 w-px sm:block', dark ? 'bg-kds-line' : 'bg-con-line')} />;
}
