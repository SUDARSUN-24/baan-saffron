import { useEffect, useState } from 'react';
import { useLang } from '../../lib/i18n';
import { Flame, Leaf, RefreshCw } from 'lucide-react';
import { cx } from '../../lib/format';

type Cell = 'P' | 'C' | null;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export function winner(b: Cell[]): { who: Cell; line: number[] } | 'draw' | null {
  for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { who: b[l[0]], line: l };
  return b.every(Boolean) ? 'draw' : null;
}

/** Minimax: the chef never loses on Hard. */
function minimax(b: Cell[], cpuTurn: boolean, depth: number): number {
  const w = winner(b);
  if (w === 'draw') return 0;
  if (w) return w.who === 'C' ? 10 - depth : depth - 10;
  const scores = b.map((c, i) => {
    if (c) return null;
    const n = [...b]; n[i] = cpuTurn ? 'C' : 'P';
    return minimax(n, !cpuTurn, depth + 1);
  }).filter((x): x is number => x !== null);
  return cpuTurn ? Math.max(...scores) : Math.min(...scores);
}

export function bestMove(b: Cell[]): number {
  let best = -Infinity, move = -1;
  b.forEach((c, i) => {
    if (c) return;
    const n = [...b]; n[i] = 'C';
    const s = minimax(n, false, 0);
    if (s > best) { best = s; move = i; }
  });
  return move;
}

export default function TicTacToe() {
  const { t } = useLang();
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [hard, setHard] = useState(false);
  const [score, setScore] = useState({ P: 0, C: 0, D: 0 });
  const result = winner(board);
  const filled = board.filter(Boolean).length;
  const cpuTurn = !result && filled % 2 === 1; // player always starts

  useEffect(() => {
    if (!cpuTurn) return;
    const id = setTimeout(() => {
      const empty = board.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
      const move = hard || Math.random() < 0.45 ? bestMove(board) : empty[Math.floor(Math.random() * empty.length)];
      setBoard((b) => b.map((c, i) => (i === move ? 'C' : c)));
    }, 550);
    return () => clearTimeout(id);
  }, [cpuTurn, board, hard]);

  useEffect(() => {
    if (!result) return;
    setScore((s) => (result === 'draw' ? { ...s, D: s.D + 1 } : result.who === 'P' ? { ...s, P: s.P + 1 } : { ...s, C: s.C + 1 }));
  }, [result]);

  const play = (i: number) => { if (!board[i] && !result && !cpuTurn) setBoard((b) => b.map((c, k) => (k === i ? 'P' : c))); };
  const line = result && result !== 'draw' ? result.line : [];
  const status = result === 'draw' ? t('game.itsDraw') : result ? (result.who === 'P' ? t('game.youWin') : t('game.chefWins')) : cpuTurn ? t('game.chefTurn') : t('game.yourTurn');

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex rounded-full bg-sand p-0.5 text-xs font-bold">
          {[false, true].map((h) => (
            <button key={String(h)} aria-pressed={hard === h} onClick={() => { setHard(h); setBoard(Array(9).fill(null)); }}
              className={cx('rounded-full px-3 py-1', hard === h ? 'bg-ink text-cream' : 'text-cocoa')}>{h ? t('game.hard') : t('game.easy')}</button>
          ))}
        </div>
        <p className="text-sm font-bold tabular text-cocoa">{t('game.you')} {score.P} · {t('game.chef')} {score.C} · {t('game.draw')} {score.D}</p>
      </div>
      <p className="mb-3 text-center font-display text-lg font-semibold" aria-live="polite">{status}</p>
      <div className="mx-auto grid max-w-[18rem] grid-cols-3 gap-2.5">
        {board.map((c, i) => (
          <button key={i} onClick={() => play(i)} aria-label={`Cell ${i + 1}${c ? (c === 'P' ? ', you' : ', chef') : ''}`}
            className={cx('grid aspect-square place-items-center rounded-2xl text-5xl shadow-soft transition', line.includes(i) ? 'bg-marigold' : 'bg-paper ring-1 ring-line', !c && !result && 'hover:bg-sand')}>
            {c && <span className="animate-pop">{c === 'P' ? <Flame className="size-10 text-tomato" strokeWidth={2.2} aria-hidden /> : <Leaf className="size-10 text-jade-deep" strokeWidth={2.2} aria-hidden />}</span>}
          </button>
        ))}
      </div>
      <button className="btn btn-ghost mt-4 w-full" onClick={() => setBoard(Array(9).fill(null))}><RefreshCw className="size-4" aria-hidden /> {t('game.again')}</button>
    </div>
  );
}
