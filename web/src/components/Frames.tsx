import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../lib/format';

/* Device frames that show a real page of the app inside an iframe, scaled to fit. Used by the split view and the landing page. */

/** Measures the space an element is given. */
export function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box] as const;
}

const PHONE_W = 390;
const PHONE_H = 844;
const BEZEL = 10;

/** An iPhone-sized page (390×844), scaled down as one piece to fit the space available. */
export function Phone({ src, title, className }: { src: string; title: string; className?: string }) {
  const [ref, box] = useBox<HTMLDivElement>();
  const scale = box.w && box.h ? Math.min(1, (box.h - BEZEL * 2) / PHONE_H, (box.w - BEZEL * 2) / PHONE_W) : 0;
  return (
    <div ref={ref} className={cx('grid min-h-0 w-full flex-1 place-items-center', className)}>
      {scale > 0 && (
        <div className="relative rounded-[2.6rem] bg-black shadow-[0_30px_80px_-20px_rgba(0,0,0,.8),0_0_0_1px_rgba(255,255,255,.08)]"
          style={{ width: PHONE_W * scale + BEZEL * 2, height: PHONE_H * scale + BEZEL * 2, padding: BEZEL }}>
          <div className="relative size-full overflow-hidden rounded-[2rem] bg-cream">
            <iframe title={title} src={src} className="absolute top-0 left-0 origin-top-left border-0"
              style={{ width: PHONE_W, height: PHONE_H, transform: `scale(${scale})` }} />
          </div>
        </div>
      )}
    </div>
  );
}

export function Monitor({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-[1.4rem] border border-white/10 bg-[#0d0b10] p-2 shadow-[0_30px_80px_-30px_rgba(0,0,0,.9)]">
      <div className="flex shrink-0 items-center gap-1.5 px-2 pt-0.5 pb-2" aria-hidden>
        <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl bg-kds-bg">{children}</div>
    </div>
  );
}

/**
 * Lays a page out at a laptop width and scales it down to the frame, so it keeps its real layout.
 * Narrow frames (phones) show the page at its natural size instead, where its mobile layout applies.
 */
const SCREEN_W = 1024;
export function ScaledFrame({ src, title, hidden }: { src: string; title: string; hidden: boolean }) {
  const [ref, box] = useBox<HTMLDivElement>();
  const scale = !box.w ? 0 : box.w < 640 ? 1 : Math.min(1, box.w / SCREEN_W);
  return (
    <div ref={ref} className={cx('absolute inset-0', hidden && 'invisible')}>
      {scale > 0 && (
        <iframe title={title} src={src} className="absolute top-0 left-0 origin-top-left border-0"
          style={{ width: box.w / scale, height: box.h / scale, transform: `scale(${scale})` }} />
      )}
    </div>
  );
}
