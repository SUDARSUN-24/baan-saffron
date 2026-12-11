import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { RESTAURANT } from '../../../shared/config';
import { endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { baht, dateLong } from '../lib/format';
import { ArrowLeft, Mail, Printer, Receipt as ReceiptIcon, Star } from 'lucide-react';
import { DemoBanner, Empty, LangToggle, Logo, Sheet, Spinner } from '../components/ui';

export default function Receipt() {
  const { sessionId = '' } = useParams();
  const { t, L, lang } = useLang();
  const q = useQuery({ queryKey: ['session', sessionId], queryFn: () => endpoints.session(sessionId) });
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState('');

  if (q.isLoading) return <div className="paper grid min-h-dvh place-items-center text-saffron-deep"><Spinner className="size-8" /></div>;
  const v = q.data;
  const bill = v?.bill;
  if (!v || !bill || bill.status !== 'paid') {
    return <div className="paper grid min-h-dvh place-items-center"><Empty icon={ReceiptIcon} title={t('receipt.notPaid')} sub={q.error instanceof Error ? q.error.message : undefined}><Link className="btn btn-primary" to="/">Home</Link></Empty></div>;
  }
  const lines = v.orders.flatMap((o) => o.items);
  const vat = Math.round(((bill.total - bill.tip) * 7) / 107);
  const coupon = v.coupons.find((c) => c.id === bill.couponId);

  const emailBody = [
    `${RESTAURANT.name} — ${t('receipt.title')} ${bill.receiptNo}`,
    `${t('common.table')} ${v.session.tableId.slice(1)} · ${dateLong(bill.paidAt ?? bill.createdAt, lang)}`,
    '',
    ...lines.map((l) => `${l.qty} × ${L(l.name)}  ${baht(l.lineTotal)}`),
    '',
    `${t('common.subtotal')}: ${baht(bill.subtotal)}`,
    ...(bill.discount ? [`${t('bill.discount')}: −${baht(bill.discount)}`] : []),
    ...(bill.tip ? [`${t('bill.tip')}: ${baht(bill.tip)}`] : []),
    `${t('common.total')}: ${baht(bill.total)}`,
    '',
    `${window.location.origin}/receipt/${v.session.id}`,
    t('receipt.thanks'),
  ].join('\n');
  const mailto = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`${RESTAURANT.name} receipt ${bill.receiptNo}`)}&body=${encodeURIComponent(emailBody)}`;

  return (
    <div className="paper min-h-dvh px-4 py-6">
      <div className="no-print mx-auto mb-4 flex max-w-md items-center justify-between">
        <Link to={`/t/${v.session.tableId}`} className="text-sm font-semibold text-cocoa"><ArrowLeft className="mr-1 inline size-4 align-[-3px]" aria-hidden />{t('common.back')}</Link>
        <LangToggle />
      </div>

      <article className="print-plain mx-auto max-w-md rounded-[1.75rem] bg-white p-6 shadow-lift">
        <header className="text-center">
          <Logo size={48} className="mx-auto" />
          <h1 className="mt-2 font-display text-2xl font-semibold">{RESTAURANT.name}</h1>
          <p className="text-xs text-muted">{L(RESTAURANT.address)}</p>
          <p className="text-xs text-muted">Tax ID {RESTAURANT.taxId}</p>
        </header>
        <div className="my-4 border-t-2 border-dashed border-line" />
        <dl className="grid grid-cols-2 gap-y-1 text-sm">
          <dt className="text-muted">{t('receipt.no')}</dt><dd className="text-right font-mono font-semibold">{bill.receiptNo}</dd>
          <dt className="text-muted">{t('receipt.date')}</dt><dd className="text-right">{dateLong(bill.paidAt ?? bill.createdAt, lang)}</dd>
          <dt className="text-muted">{t('common.table')}</dt><dd className="text-right font-semibold">{v.session.tableId}</dd>
        </dl>
        <div className="my-4 border-t-2 border-dashed border-line" />
        <ul className="space-y-2 text-sm">
          {lines.map((l) => (
            <li key={l.id} className="flex gap-2">
              <span className="w-6 tabular">{l.qty}×</span>
              <span className="flex-1">{L(l.name)}{l.options.length > 0 && <span className="block text-xs text-muted">{l.options.map((o) => L(o.name)).join(' · ')}</span>}</span>
              <span className="tabular">{baht(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <div className="my-4 border-t-2 border-dashed border-line" />
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span>{t('common.subtotal')}</span><span className="tabular">{baht(bill.subtotal)}</span></div>
          {bill.discount > 0 && <div className="flex justify-between"><span>{t('bill.discount')}{coupon && ` (${L(coupon.label)})`}</span><span className="tabular">−{baht(bill.discount)}</span></div>}
          {bill.tip > 0 && <div className="flex justify-between"><span>{t('bill.tip')}{bill.tipPct ? ` ${bill.tipPct}%` : ''}</span><span className="tabular">{baht(bill.tip)}</span></div>}
          <div className="flex justify-between pt-1 text-xl font-bold"><span>{t('common.total')}</span><span className="tabular">{baht(bill.total)}</span></div>
          <p className="text-right text-xs text-muted">{t('bill.vat')}: {baht(vat)}</p>
        </div>
        <div className="my-4 border-t-2 border-dashed border-line" />
        <p className="mb-1 text-xs font-bold tracking-wide text-muted uppercase">{t('receipt.payments')}</p>
        <ul className="space-y-1 text-sm">
          {bill.parts.map((p) => (
            <li key={p.id} className="flex justify-between">
              <span>{bill.parts.length > 1 ? `${t('bill.person')} ${p.idx + 1} · ` : ''}{p.method === 'card' ? `Card •••• ${p.cardLast4}` : 'PromptPay'}</span>
              <span className="tabular">{baht(p.amount)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-center font-display text-lg">{t('receipt.thanks')}</p>
        <p className="mt-2 text-center text-[0.7rem] text-muted">DEMO RECEIPT — fictional restaurant, no real payment was made.</p>
      </article>

      <div className="no-print mx-auto mt-5 flex max-w-md flex-col gap-3">
        <button className="btn btn-primary py-4" onClick={() => window.print()}><Printer className="size-4.5" aria-hidden /> {t('receipt.print')}</button>
        <button className="btn btn-saffron py-4" onClick={() => setEmailOpen(true)}><Mail className="size-4.5" aria-hidden /> {t('receipt.email')}</button>
        <Link to={`/review/${v.session.id}`} className="btn btn-ghost py-3.5"><Star className="size-4.5" aria-hidden /> {t('bill.review')}</Link>
      </div>

      <Sheet open={emailOpen} onClose={() => setEmailOpen(false)} title={t('receipt.emailTitle')}>
        <p className="mb-3 text-sm text-muted">{t('receipt.emailSub')}</p>
        <label className="block"><span className="mb-1 block text-sm font-semibold">{t('receipt.yourEmail')}</span>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
        <div className="mt-4 overflow-hidden rounded-2xl border border-line">
          <div className="border-b border-line bg-sand/60 px-4 py-2 text-xs">
            <p><b>From:</b> receipts@baan-saffron.example</p>
            <p><b>To:</b> {email || '…'}</p>
            <p><b>Subject:</b> {RESTAURANT.name} receipt {bill.receiptNo}</p>
          </div>
          <pre className="max-h-56 overflow-auto bg-white p-4 font-sans text-xs whitespace-pre-wrap">{emailBody}</pre>
        </div>
        <a href={mailto} className="btn btn-primary mt-4 w-full py-4"><Mail className="size-4.5" aria-hidden /> {t('receipt.emailOpen')}</a>
        <div className="mt-3"><DemoBanner /></div>
      </Sheet>
    </div>
  );
}
