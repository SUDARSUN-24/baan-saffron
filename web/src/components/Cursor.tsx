import { useEffect, useRef, useState } from 'react';

/**
 * Saffron-flower cursor for mouse and trackpad users.
 * A small chili dot sits exactly on the pointer; the flower from the logo follows a beat behind,
 * opens up over anything clickable and sends out a small ripple on click.
 * Touch screens never see it, text fields keep the normal text cursor,
 * and with "reduce motion" the flower follows directly without spinning or ripples.
 */
const CLICKABLE = 'a[href], button, [role=button], [role=tab], [role=switch], [role=radio], [role=checkbox], label, select, summary';
const TEXT = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]), textarea, [contenteditable=true]';

export function Cursor() {
  const [on] = useState(() => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const dot = useRef<HTMLDivElement>(null);
  const flower = useRef<HTMLDivElement>(null);
  const ripples = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    root.classList.add('has-cursor');
    let x = -100, y = -100, fx = -100, fy = -100, frame = 0;
    const setState = (key: string, value: boolean) => {
      for (const el of [dot.current, flower.current]) el?.toggleAttribute(`data-${key}`, value);
    };

    const tick = () => {
      // The flower eases towards the pointer; with reduced motion it jumps straight there
      const k = reduced.matches ? 1 : 0.2;
      fx += (x - fx) * k;
      fy += (y - fy) * k;
      if (flower.current) flower.current.style.transform = `translate3d(${fx}px, ${fy}px, 0)`;
      frame = Math.abs(x - fx) + Math.abs(y - fy) > 0.1 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      setState('shown', true);
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const over = (e: Event) => {
      const t = e.target instanceof Element ? e.target : null;
      // Live previews (iframes) draw their own cursor inside, so hide this one while over them
      if (t?.tagName === 'IFRAME') { setState('shown', false); return; }
      const text = !!t?.closest(TEXT);
      const hit = t?.closest(CLICKABLE) as HTMLButtonElement | null;
      setState('text', text);
      setState('hover', !text && !!hit && !hit.disabled && hit.getAttribute('aria-disabled') !== 'true');
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      setState('down', true);
      if (reduced.matches || !ripples.current) return;
      const r = document.createElement('span');
      r.className = 'cursor-ripple';
      r.style.left = `${e.clientX}px`;
      r.style.top = `${e.clientY}px`;
      ripples.current.appendChild(r);
      r.addEventListener('animationend', () => r.remove(), { once: true });
    };
    const up = () => setState('down', false);
    const leave = () => setState('shown', false);

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    document.addEventListener('mouseover', over, { passive: true });
    document.documentElement.addEventListener('mouseleave', leave);
    return () => {
      cancelAnimationFrame(frame);
      root.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      document.removeEventListener('mouseover', over);
      document.documentElement.removeEventListener('mouseleave', leave);
    };
  }, [on]);

  if (!on) return null;
  return (
    <div aria-hidden className="cursor-layer">
      <div ref={ripples} />
      <div ref={flower} className="cursor-flower">
        <span className="cursor-flower__bloom">
          <svg viewBox="0 0 64 64" className="cursor-flower__spin">
            <g><path d="M32 6c7 9 7 19 0 26-7-7-7-17 0-26z" /><path d="M58 32c-9 7-19 7-26 0 7-7 17-7 26 0z" /><path d="M32 58c-7-9-7-19 0-26 7 7 7 17 0 26z" /><path d="M6 32c9-7 19-7 26 0-7 7-17 7-26 0z" /></g>
          </svg>
        </span>
      </div>
      <div ref={dot} className="cursor-dot" />
    </div>
  );
}
