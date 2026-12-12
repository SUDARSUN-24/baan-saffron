import { useEffect, useState } from 'react';
import { PROMPTPAY_COUNTDOWN_S } from '../../../../shared/config';
import type { BillPart } from '../../lib/types-extra';
import { endpoints } from '../../lib/api';
import { useLang } from '../../lib/i18n';
import { baht, cx } from '../../lib/format';
import { DemoBanner, QR, Sheet, Spinner, useToast } from '../../components/ui';
import { useCustomer } from './CustomerApp';
import { CreditCard, Lock, QrCode, RefreshCw } from 'lucide-react';

export default function PaymentSheet({ part, onClose }: { part: BillPart | null; onClose: () => void }) {
  const { t } = useLang();
  const [method, setMethod] = useState<'promptpay' | 'card'>('promptpay');
  if (!part) return null;
  return (
    <Sheet open onClose={onClose} title={`${t('pay.title')} · ${baht(part.amount)}`}>
      <div className="mb-4"><DemoBanner /></div>
      <div className="mb-4 grid grid-cols-2 rounded-full bg-sand p-1">
        {(['promptpay', 'card'] as const).map((m) => (
          <button key={m} aria-pressed={method === m} onClick={() => setMethod(m)}
            className={cx('rounded-full py-2.5 text-sm font-bold transition', method === m ? 'bg-ink text-cream shadow' : 'text-cocoa')}>
            <span className="inline-flex items-center gap-1.5">{m === 'promptpay' ? <QrCode className="size-4" aria-hidden /> : <CreditCard className="size-4" aria-hidden />}{m === 'promptpay' ? t('pay.promptpay') : t('pay.card')}</span>
          </button>
        ))}
      </div>
      {method === 'promptpay' ? <PromptPay part={part} onPaid={onClose} /> : <CardForm part={part} onPaid={onClose} />}
    </Sheet>
  );
}

function usePay(part: BillPart, onPaid: () => void) {
  const { t } = useLang();
  const { refresh } = useCustomer();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pay = async (body: unknown) => {
    setBusy(true); setError(null);
    try {
      await endpoints.pay(part.id, body);
      toast(`✓ ${t('pay.success')} · ${baht(part.amount)}`);
      refresh();
      onPaid();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
    } finally { setBusy(false); }
  };
  return { pay, busy, error };
}

/** Mock PromptPay: the QR encodes this demo's own "pay" page, never a real PromptPay account. */
function PromptPay({ part, onPaid }: { part: BillPart; onPaid: () => void }) {
  const { t } = useLang();
  const { pay, busy, error } = usePay(part, onPaid);
  const [deadline, setDeadline] = useState(() => Date.now() + PROMPTPAY_COUNTDOWN_S * 1000);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const left = Math.max(0, Math.round((deadline - now) / 1000));
  const expired = left === 0;
  const url = `${window.location.origin}/pay/${part.id}`;

  return (
    <div className="text-center">
      <div className="mx-auto w-fit overflow-hidden rounded-3xl border border-line bg-white shadow-soft">
        <div className="flex items-center justify-center gap-2 bg-ink px-5 py-2.5 text-sm font-bold text-cream">
          ▦ PromptPay-style QR <span className="text-turmeric">· demo</span>
        </div>
        <div className={cx('relative p-4', expired && 'opacity-20 blur-[2px]')}>
          <QR value={url} size={200} />
        </div>
        <div className="border-t border-line px-5 py-3">
          <p className="text-xs text-muted">Baan Saffron (demo merchant)</p>
          <p className="font-display text-3xl font-semibold tabular">{baht(part.amount)}</p>
        </div>
      </div>
      <p className="mt-3 text-sm font-semibold tabular" aria-live="polite">
        {expired ? <span className="text-chili">{t('pay.expired')}</span> : <>{t('pay.expires')} <span className="text-chili">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span></>}
      </p>
      <p className="mx-auto mt-1 max-w-xs text-xs text-muted">{t('pay.scan')}</p>
      {error && <p className="mt-3 text-sm font-semibold text-chili">{error}</p>}
      {expired
        ? <button className="btn btn-ghost mt-4 w-full" onClick={() => setDeadline(Date.now() + PROMPTPAY_COUNTDOWN_S * 1000)}><RefreshCw className="size-4" aria-hidden />{t('pay.refresh')}</button>
        : <button className="btn btn-primary mt-4 w-full py-4" disabled={busy} onClick={() => pay({ method: 'promptpay' })}>{busy ? <><Spinner /> {t('pay.processing')}</> : `✓ ${t('pay.simulate')}`}</button>}
    </div>
  );
}

function CardForm({ part, onPaid }: { part: BillPart; onPaid: () => void }) {
  const { t } = useLang();
  const { pay, busy, error } = usePay(part, onPaid);
  const [number, setNumber] = useState('');
  const [exp, setExp] = useState('');
  const [cvc, setCvc] = useState('');
  const [name, setName] = useState('');
  const fmtNumber = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
  const fmtExp = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
  const fill = () => { setNumber('4242 4242 4242 4242'); setExp('12/30'); setCvc('123'); setName('Demo Guest'); };

  return (
    <form onSubmit={(e) => { e.preventDefault(); void pay({ method: 'card', card: { number, exp, cvc, name } }); }} className="space-y-3">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink via-cocoa to-chili-deep p-5 text-cream shadow-lift">
        <div className="absolute -right-10 -bottom-12 size-40 rounded-full bg-saffron/25 blur-xl" />
        <p className="text-xs font-bold tracking-[0.2em] opacity-70">DEMO CARD</p>
        <p className="mt-6 font-mono text-xl tracking-widest tabular">{number || '•••• •••• •••• ••••'}</p>
        <div className="mt-4 flex justify-between text-xs"><span className="uppercase">{name || 'Name'}</span><span className="tabular">{exp || 'MM/YY'}</span></div>
      </div>
      <label className="block"><span className="mb-1 block text-sm font-semibold">{t('pay.cardNumber')}</span>
        <input className="input font-mono tabular" inputMode="numeric" autoComplete="off" value={number} onChange={(e) => setNumber(fmtNumber(e.target.value))} placeholder="4242 4242 4242 4242" required /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className="mb-1 block text-sm font-semibold">{t('pay.exp')}</span>
          <input className="input tabular" inputMode="numeric" autoComplete="off" value={exp} onChange={(e) => setExp(fmtExp(e.target.value))} placeholder="12/30" required /></label>
        <label className="block"><span className="mb-1 block text-sm font-semibold">{t('pay.cvc')}</span>
          <input className="input tabular" inputMode="numeric" autoComplete="off" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="123" required /></label>
      </div>
      <label className="block"><span className="mb-1 block text-sm font-semibold">{t('pay.name')}</span>
        <input className="input" autoComplete="off" value={name} onChange={(e) => setName(e.target.value.slice(0, 40))} /></label>
      <div className="flex items-start gap-2 rounded-2xl bg-sand/70 p-3 text-xs text-cocoa">
        <span aria-hidden>ⓘ</span><span className="flex-1">{t('pay.testHint')}</span>
        <button type="button" onClick={fill} className="shrink-0 rounded-full bg-ink px-3 py-1 font-bold text-cream">{t('pay.useTest')}</button>
      </div>
      {error && <p className="rounded-xl bg-chili/10 p-3 text-sm font-semibold text-chili" role="alert">{error}</p>}
      <button className="btn btn-primary w-full py-4" disabled={busy}>{busy ? <><Spinner /> {t('pay.processing')}</> : <><Lock className="size-4" aria-hidden />{t('pay.payNow', { v: part.amount.toLocaleString() })}</>}</button>
    </form>
  );
}
