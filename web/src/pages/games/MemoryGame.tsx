import { useEffect, useState } from 'react';
import { useLang } from '../../lib/i18n';
import { cx } from '../../lib/format';

const SPICES = ['🌶️', '🧄', '🧅', '🥥', '🍋', '🌿', '🫚', '⭐'];

interface Card { id: number; face: string; matched: boolean }
function deal(): Card[] {
  const faces = [...SPICES, ...SPICES];
  for (let i = faces.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [faces[i], faces[j]] = [faces[j], faces[i]]; }
  return faces.map((face, id) => ({ id, face, matched: false }));
}

/** Spice match: classic memory pairs on a 4×4 board. */
export default function MemoryGame() {
  const { t } = useLang();
  const [cards, setCards] = useState(deal);
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const done = cards.every((c) => c.matched);

  useEffect(() => {
    if (!start || done) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [start, done]);

  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || cards[i].matched) return;
    if (!start) { setStart(Date.now()); setNow(Date.now()); }
    const next = [...open, i];
    setOpen(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = next;
      if (cards[a].face === cards[b].face) {
        setTimeout(() => { setCards((cs) => cs.map((c, k) => (k === a || k === b ? { ...c, matched: true } : c))); setOpen([]); }, 350);
      } else {
        setTimeout(() => setOpen([]), 800);
      }
    }
  };
  const reset = () => { setCards(deal()); setOpen([]); setMoves(0); setStart(null); };
  const secs = start ? Math.floor((now - start) / 1000) : 0;

  return (
    <div>
      <div className="mb-3 flex justify-between text-sm font-bold text-cocoa">
        <span>{t('game.moves')}: <span className="tabular">{moves}</span></span>
        <span>{t('game.time')}: <span className="tabular">{secs}s</span></span>
      </div>
      <div className="grid grid-cols-4 gap-2.5">
        {cards.map((c, i) => {
          const up = c.matched || open.includes(i);
          return (
            <button key={c.id} onClick={() => flip(i)} aria-label={up ? c.face : 'Hidden card'}
              className="aspect-square [perspective:600px]">
              <span className={cx('relative block size-full transition-transform duration-300 [transform-style:preserve-3d]', up && '[transform:rotateY(180deg)]')}>
                <span className="absolute inset-0 grid place-items-center rounded-2xl bg-chili text-2xl text-turmeric shadow-soft [backface-visibility:hidden]">✿</span>
                <span className={cx('absolute inset-0 grid place-items-center rounded-2xl text-3xl shadow-soft [backface-visibility:hidden] [transform:rotateY(180deg)]', c.matched ? 'bg-leaf-soft' : 'bg-paper ring-2 ring-saffron')}>{c.face}</span>
              </span>
            </button>
          );
        })}
      </div>
      {done && (
        <div className="mt-4 rounded-2xl bg-leaf p-4 text-center text-white animate-pop">
          <p className="font-display text-xl font-semibold">{t('game.won')}</p>
          <p className="text-sm opacity-90">{moves} {t('game.moves').toLowerCase()} · {secs}s</p>
        </div>
      )}
      <button className="btn btn-ghost mt-4 w-full" onClick={reset}>↻ {t('game.again')}</button>
    </div>
  );
}
