import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { endpoints } from '../lib/api';
import { useLang } from '../lib/i18n';
import { cx } from '../lib/format';
import { HeartHandshake, Star } from 'lucide-react';
import { LangToggle, Logo, Spinner, useToast } from '../components/ui';

/** Mock review page — stands in for a Google/TripAdvisor review link. Reviews go to the owner dashboard. */
export default function Review() {
  const { sessionId = '' } = useParams();
  const { t } = useLang();
  const toast = useToast();
  const q = useQuery({ queryKey: ['session', sessionId], queryFn: () => endpoints.session(sessionId) });
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      await endpoints.review(sessionId, rating, [tags.join(', '), comment.trim()].filter(Boolean).join(' — '));
      setDone(true);
    } catch (e) { toast(e instanceof Error ? e.message : 'Error', 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div className="paper grid min-h-dvh place-items-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="mb-4 flex justify-end"><LangToggle /></div>
        <div className="card p-6 text-center">
          <Logo size={52} className="mx-auto" />
          {done ? (
            <div className="py-6 animate-pop">
              <HeartHandshake className="mx-auto size-12 text-cobalt" strokeWidth={1.6} aria-hidden />
              <h1 className="mt-3 font-display text-2xl font-semibold">{t('review.thanks')}</h1>
              {q.data && <Link to={`/t/${q.data.session.tableId}`} className="btn btn-ghost mt-5">{t('common.back')}</Link>}
            </div>
          ) : (
            <>
              <h1 className="mt-3 font-display text-2xl font-semibold">{t('review.title')}</h1>
              <p className="mt-1 text-xs text-muted">{t('review.sub')}</p>
              <div className="my-5 flex justify-center gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    onMouseEnter={() => setHover(n)} onClick={() => setRating(n)}
                    className={cx('p-0.5 transition hover:-translate-y-0.5', (hover || rating) >= n ? 'text-marigold' : 'text-line')}><Star className="size-11" fill="currentColor" strokeWidth={1.2} aria-hidden /></button>
                ))}
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {t('review.tags').split('|').map((tag) => (
                  <button key={tag} aria-pressed={tags.includes(tag)} className="chip text-xs" onClick={() => setTags((x) => (x.includes(tag) ? x.filter((y) => y !== tag) : [...x, tag]))}>{tag}</button>
                ))}
              </div>
              <textarea className="input mt-4 min-h-24" maxLength={400} placeholder={t('review.comment')} value={comment} onChange={(e) => setComment(e.target.value)} />
              <button className="btn btn-primary mt-4 w-full py-4" disabled={!rating || busy || q.isLoading} onClick={send}>{busy && <Spinner />} {t('review.send')}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
