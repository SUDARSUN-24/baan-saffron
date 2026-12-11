import { useState } from 'react';
import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { baht } from '../lib/format';
import { Check, CircleCheck, CircleHelp } from 'lucide-react';
import { DemoBanner, Empty, LangToggle, Logo, Spinner } from '../components/ui';

/** What a guest sees after scanning the mock PromptPay QR with a second phone. */
export default function PayScan() {
  const { partId = '' } = useParams();
  const { t } = useLang();
  const q = useQuery({ queryKey: ['pay', partId], queryFn: () => endpoints.payInfo(partId) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pay = async () => {
    setBusy(true); setError(null);
    try { await endpoints.pay(partId, { method: 'promptpay' }); await q.refetch(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Error'); }
    finally { setBusy(false); }
  };

  if (q.isLoading) return <div className="paper grid min-h-dvh place-items-center text-saffron-deep"><Spinner className="size-8" /></div>;
  if (!q.data) return <div className="paper grid min-h-dvh place-items-center"><Empty icon={CircleHelp} title="Payment not found" sub={q.error instanceof Error ? q.error.message : undefined} /></div>;
  const { part, tableId, receiptNo, billStatus } = q.data;
  const paid = part.status === 'paid';

  return (
    <div className="paper grid min-h-dvh place-items-center px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="mb-4 flex justify-end"><LangToggle /></div>
        <div className="card overflow-hidden text-center">
          <div className="bg-ink px-5 py-3 text-sm font-bold text-cream">▦ PromptPay-style payment <span className="text-turmeric">· demo</span></div>
          <div className="p-6">
            <Logo size={48} className="mx-auto" />
            <p className="mt-2 font-semibold">Baan Saffron · {t('common.table')} {tableId.slice(1)}</p>
            <p className="font-mono text-xs text-muted">{receiptNo}</p>
            <p className="my-5 font-display text-5xl font-semibold tabular">{baht(part.amount)}</p>
            {paid ? (
              <div className="animate-pop rounded-2xl bg-leaf p-4 font-bold text-white"><CircleCheck className="mr-1.5 inline size-5 align-[-4px]" aria-hidden />{t('pay.success')}</div>
            ) : billStatus === 'void' ? (
              <p className="rounded-2xl bg-saffron/20 p-4 text-sm font-semibold">{t('bill.stale')}</p>
            ) : (
              <button className="btn btn-primary w-full py-4" disabled={busy} onClick={pay}>{busy ? <Spinner /> : <Check className="size-4.5" aria-hidden />} {t('pay.simulate')}</button>
            )}
            {error && <p className="mt-3 text-sm font-semibold text-chili">{error}</p>}
            <div className="mt-5"><DemoBanner /></div>
          </div>
        </div>
      </div>
    </div>
  );
}
