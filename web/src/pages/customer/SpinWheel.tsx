import { useRef, useState } from 'react';
import { SPIN_PRIZES } from '../../../../shared/config';
import { endpoints } from '../../lib/api';
import { useLang } from '../../lib/i18n';
import { Spinner, useToast } from '../../components/ui';
import { PartyPopper, RotateCw } from 'lucide-react';

const SEG = 360 / SPIN_PRIZES.length;
const pt = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [100 + r * Math.sin(a), 100 - r * Math.cos(a)];
};

/** The server picks the prize; the wheel just animates to it. */
export function SpinWheel({ sessionId, disabled, onDone }: { sessionId: string; disabled: boolean; onDone: () => void }) {
  const { t, L } = useLang();
  const toast = useToast();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [won, setWon] = useState<string | null>(null);
  const pending = useRef<(() => void) | null>(null);

  const spin = async () => {
    setSpinning(true);
    try {
      const r = await endpoints.spin(sessionId);
      const jitter = (Math.random() - 0.5) * SEG * 0.6;
      const target = 360 * 6 - (r.prizeIndex * SEG + SEG / 2 + jitter);
      setRotation((cur) => cur - (cur % 360) + target);
      // Reveal when the wheel stops (transitionend). The timeout covers browsers that skip the
      // transition, e.g. reduced motion or a background tab.
      let revealed = false;
      const reveal = () => {
        if (revealed) return;
        revealed = true;
        pending.current = null;
        setWon(L(r.prize.label));
        setSpinning(false);
        onDone();
      };
      pending.current = reveal;
      setTimeout(reveal, 6000);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Error', 'error');
      setSpinning(false);
      onDone();
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[17rem]">
        <svg viewBox="0 0 200 200" className="w-full drop-shadow-[0_10px_18px_rgba(42,26,18,.25)]" role="img" aria-label="Prize wheel">
          <g onTransitionEnd={() => pending.current?.()} style={{ transform: `rotate(${rotation}deg)`, transformOrigin: '100px 100px', transition: 'transform 4.2s cubic-bezier(0.12, 0.8, 0.12, 1)' }}>
            {SPIN_PRIZES.map((p, i) => {
              const [x1, y1] = pt(i * SEG, 96);
              const [x2, y2] = pt((i + 1) * SEG, 96);
              const mid = i * SEG + SEG / 2;
              const [tx, ty] = pt(mid, 62);
              return (
                <g key={p.id}>
                  <path d={`M100 100 L${x1} ${y1} A96 96 0 0 1 ${x2} ${y2} Z`} fill={p.color} stroke="#FFFAF2" strokeWidth="2" />
                  <text x={tx} y={ty} transform={`rotate(${mid} ${tx} ${ty})`} textAnchor="middle" dominantBaseline="middle"
                    fill="#FFFAF2" fontSize="10.5" fontWeight="800" fontFamily="Plus Jakarta Sans, IBM Plex Sans Thai, sans-serif">
                    {L(p.label)}
                  </text>
                </g>
              );
            })}
            <circle cx="100" cy="100" r="96" fill="none" stroke="#2A1A12" strokeWidth="3" />
            {Array.from({ length: 12 }, (_, i) => { const [x, y] = pt(i * 30, 90); return <circle key={i} cx={x} cy={y} r="2.2" fill="#FFFAF2" />; })}
          </g>
          <circle cx="100" cy="100" r="17" fill="#2A1A12" />
          <circle cx="100" cy="100" r="11" fill="#F6C453" />
        </svg>
        <div className="absolute -top-1 left-1/2 -translate-x-1/2" aria-hidden>
          <svg width="28" height="34" viewBox="0 0 28 34"><path d="M14 34 L2 8 A13 13 0 1 1 26 8 Z" fill="#2A1A12" /><circle cx="14" cy="11" r="5" fill="#F6C453" /></svg>
        </div>
      </div>
      {won ? (
        <p className="mt-4 rounded-2xl bg-leaf px-5 py-3 text-center font-bold text-white animate-pop"><PartyPopper className="mr-1.5 inline size-5 align-[-0.2em]" aria-hidden />{t('wait.youWon')}: {won}</p>
      ) : (
        <button className="btn btn-saffron mt-4 px-8 text-lg" disabled={disabled || spinning} onClick={spin}>
          {spinning ? <Spinner /> : <RotateCw className="size-5" aria-hidden />} {t('wait.spinNow')}
        </button>
      )}
    </div>
  );
}
