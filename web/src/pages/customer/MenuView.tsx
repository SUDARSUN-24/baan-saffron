import { useEffect, useMemo, useState } from 'react';
import type { MenuItem, OptionSelection } from '../../lib/types-extra';
import { defaultSelection, resolveOptions, unitPrice } from '../../../../shared/pricing';
import { useLang } from '../../lib/i18n';
import { cart } from '../../lib/cart';
import { baht, cx } from '../../lib/format';
import { FoodArt, Sheet, Spicy, Spinner, useToast } from '../../components/ui';
import { useCustomer } from './CustomerApp';

export default function MenuView() {
  const { t, L, lang } = useLang();
  const { tableId, menu, view } = useCustomer();
  const [query, setQuery] = useState('');
  const [veg, setVeg] = useState(false);
  const [cat, setCat] = useState<string>('all');
  const [selected, setSelected] = useState<MenuItem | null>(null);

  const items = menu?.items ?? [];
  const q = query.trim().toLowerCase();
  const match = (m: MenuItem) =>
    (!veg || m.veg) &&
    (!q || [m.name.en, m.name.th, m.desc.en, m.desc.th].some((s) => s.toLowerCase().includes(q)));
  const combos = items.filter((m) => m.kind === 'combo' && match(m));
  const sections = useMemo(() => (menu?.categories ?? []).map((c) => ({ c, items: items.filter((m) => m.categoryId === c.id && match(m)) })).filter((s) => s.items.length),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [menu, q, veg]);

  const jump = (id: string) => {
    setCat(id);
    document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!menu) return <div className="grid place-items-center py-24 text-saffron-deep"><Spinner className="size-8" /></div>;
  const ordered = view.orders.length > 0;

  return (
    <div>
      {!ordered && !q && (
        <section className="relative mb-5 overflow-hidden rounded-[1.6rem] bg-chili p-5 text-cream shadow-lift">
          <div className="absolute -top-10 -right-8 size-40 rounded-full bg-saffron/40 blur-2xl" />
          <div className="absolute -bottom-12 left-10 size-32 rounded-full bg-turmeric/30 blur-2xl" />
          <p className="relative text-sm font-semibold opacity-90">{t('menu.hello')}</p>
          <h1 className="relative font-display text-[2rem] leading-tight font-semibold">Baan Saffron</h1>
          <p className="relative mt-2 text-sm leading-relaxed opacity-90">{t('menu.helloSub')}</p>
        </section>
      )}

      <div className="relative">
        <input
          type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('menu.search')}
          className="input rounded-full !pl-11" aria-label={t('menu.search')}
        />
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden>🔍</span>
      </div>

      <div className="no-scrollbar sticky top-[4.4rem] z-20 -mx-4 mt-3 flex gap-2 overflow-x-auto bg-cream/90 px-4 py-2.5 backdrop-blur-md">
        <button className="chip" aria-pressed={veg} onClick={() => setVeg((v) => !v)}>🌱 {t('menu.vegOnly')}</button>
        <span className="my-1 w-px shrink-0 bg-line" />
        {combos.length > 0 && <button className="chip" aria-pressed={cat === 'combos'} onClick={() => jump('combos')}>🍱 {t('menu.combos')}</button>}
        {sections.map(({ c }) => (
          <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => jump(c.id)}>{c.emoji} {L(c.name)}</button>
        ))}
      </div>

      {combos.length > 0 && (
        <section id="sec-combos" className="scroll-mt-32 pt-4">
          <h2 className="mb-3 font-display text-2xl font-semibold">{t('menu.combos')}</h2>
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
            {combos.map((m) => (
              <button key={m.id} onClick={() => m.available && setSelected(m)} disabled={!m.available}
                className="card w-64 shrink-0 snap-start overflow-hidden text-left transition active:scale-[0.98] disabled:opacity-60">
                <FoodArt item={m} size="lg" className="h-32 w-full" />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-display text-lg leading-tight font-semibold">{L(m.name)}</p>
                    {m.compareAt && <span className="shrink-0 rounded-full bg-leaf px-2 py-0.5 text-[0.7rem] font-bold text-white">{t('menu.save')} {baht(m.compareAt - m.price)}</span>}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{L(m.desc)}</p>
                  <p className="mt-2 font-bold tabular">
                    {baht(m.price)} {m.compareAt && <span className="ml-1 text-xs font-semibold text-muted line-through">{baht(m.compareAt)}</span>}
                    {!m.available && <span className="ml-2 text-xs text-chili">{t('common.soldOut')}</span>}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {sections.map(({ c, items }) => (
        <section key={c.id} id={`sec-${c.id}`} className="scroll-mt-32 pt-5">
          <h2 className="mb-3 flex items-baseline gap-2 font-display text-2xl font-semibold">
            {L(c.name)} <span className="font-sans text-sm font-semibold text-muted">{lang === 'en' ? c.name.th : c.name.en}</span>
          </h2>
          <ul className="space-y-3">
            {items.map((m) => <ItemRow key={m.id} item={m} onOpen={() => setSelected(m)} />)}
          </ul>
        </section>
      ))}

      {!combos.length && !sections.length && <p className="py-16 text-center text-muted">{t('menu.noResults')}</p>}

      <ItemSheet item={selected} onClose={() => setSelected(null)} tableId={tableId} />
    </div>
  );
}

function ItemRow({ item, onOpen }: { item: MenuItem; onOpen: () => void }) {
  const { t, L, lang } = useLang();
  const sold = !item.available;
  return (
    <li>
      <button onClick={onOpen} disabled={sold}
        className={cx('card flex w-full gap-3 p-3 text-left transition active:scale-[0.99]', sold && 'opacity-55')}>
        <FoodArt item={item} className={cx('size-24 rounded-2xl', sold && 'grayscale')} />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start gap-2">
            <p className="flex-1 leading-tight font-bold">{L(item.name)}</p>
            {item.popular && !sold && <span className="shrink-0 rounded-full bg-turmeric/40 px-2 py-0.5 text-[0.65rem] font-bold text-cocoa">★ {t('common.popular')}</span>}
          </div>
          <p className="text-xs text-muted">{lang === 'en' ? item.name.th : item.name.en}</p>
          <p className="mt-1 line-clamp-2 text-xs leading-snug text-cocoa/80">{L(item.desc)}</p>
          <div className="mt-auto flex items-center gap-2 pt-2">
            <span className="font-bold tabular">{baht(item.price)}</span>
            {item.veg && <span className="rounded-full bg-leaf-soft px-1.5 py-0.5 text-[0.65rem] font-bold text-leaf">🌱 {t('common.veg')}</span>}
            <Spicy level={item.spicy} />
            <span className="text-[0.7rem] text-muted">⏱ {item.prepMin} {t('common.min')}</span>
            <span className="ml-auto">
              {sold
                ? <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-cream">{t('common.soldOut')}</span>
                : <span className="grid size-8 place-items-center rounded-full bg-chili text-xl leading-none font-bold text-white" aria-hidden>+</span>}
            </span>
          </div>
        </div>
      </button>
    </li>
  );
}

function ItemSheet({ item, onClose, tableId }: { item: MenuItem | null; onClose: () => void; tableId: string }) {
  const { t, L, lang } = useLang();
  const { menu } = useCustomer();
  const toast = useToast();
  const [sel, setSel] = useState<OptionSelection>({});
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  useEffect(() => { if (item) { setSel(defaultSelection(item)); setQty(1); setNote(''); } }, [item]);
  if (!item) return null;

  let unit = item.price;
  let valid = true;
  try { unit = unitPrice(item, resolveOptions(item, sel)); } catch { valid = false; }
  const live = menu?.items.find((m) => m.id === item.id);
  const soldOut = live ? !live.available : false;
  const comboNames = item.comboItems.map((id) => menu?.items.find((m) => m.id === id)).filter(Boolean) as MenuItem[];

  const toggle = (gid: string, cid: string, single: boolean) => setSel((s) => {
    const cur = s[gid] ?? [];
    return { ...s, [gid]: single ? [cid] : cur.includes(cid) ? cur.filter((x) => x !== cid) : [...cur, cid] };
  });

  return (
    <Sheet open onClose={onClose}>
      <FoodArt item={item} size="xl" className="-mx-5 -mt-12 mb-4 h-52" />
      <h2 className="font-display text-[1.75rem] leading-tight font-semibold">{L(item.name)}</h2>
      <p className="text-sm text-muted">{lang === 'en' ? item.name.th : item.name.en}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        {item.veg && <span className="rounded-full bg-leaf-soft px-2 py-0.5 font-bold text-leaf">🌱 {t('common.veg')}</span>}
        <Spicy level={item.spicy} />
        <span className="text-muted">⏱ {t('menu.prep')} {item.prepMin} {t('common.min')}</span>
      </div>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-cocoa">{L(item.desc)}</p>

      {comboNames.length > 0 && (
        <div className="mt-4 rounded-2xl bg-sand/60 p-3">
          <p className="mb-2 text-xs font-bold tracking-wide text-muted uppercase">{t('menu.includes')}</p>
          <ul className="space-y-1.5">
            {comboNames.map((m, i) => <li key={i} className="flex items-center gap-2 text-sm font-semibold"><span aria-hidden>{m.emoji}</span>{L(m.name)}</li>)}
          </ul>
        </div>
      )}

      {item.options.map((g) => (
        <fieldset key={g.id} className="mt-5">
          <legend className="mb-2 flex w-full items-center justify-between font-bold">
            {L(g.name)}
            <span className={cx('rounded-full px-2 py-0.5 text-[0.65rem] font-bold uppercase', g.required ? 'bg-chili/10 text-chili' : 'bg-sand text-muted')}>{g.required ? t('menu.required') : t('menu.optional')}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {g.choices.map((c) => {
              const on = (sel[g.id] ?? []).includes(c.id);
              return (
                <button key={c.id} role={g.type === 'single' ? 'radio' : 'checkbox'} aria-checked={on} className="chip"
                  onClick={() => toggle(g.id, c.id, g.type === 'single')}>
                  {g.type === 'multi' && <span aria-hidden>{on ? '✓' : '+'}</span>}
                  {L(c.name)}{c.price > 0 && <span className="opacity-70">+{baht(c.price)}</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      <label className="mt-5 block">
        <span className="mb-2 block font-bold">{t('menu.note')}</span>
        <input className="input" value={note} maxLength={140} onChange={(e) => setNote(e.target.value)} placeholder={t('menu.notePh')} />
      </label>

      <div className="sticky bottom-0 -mx-5 mt-5 flex items-center gap-3 border-t border-line bg-paper px-5 pt-4">
        <div className="flex items-center rounded-full bg-sand p-1">
          <button className="grid size-10 place-items-center rounded-full text-xl font-bold" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Less">−</button>
          <span className="w-8 text-center text-lg font-bold tabular" aria-live="polite">{qty}</span>
          <button className="grid size-10 place-items-center rounded-full text-xl font-bold" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="More">+</button>
        </div>
        <button className="btn btn-primary flex-1" disabled={!valid || soldOut}
          onClick={() => {
            cart.add(tableId, item.id, qty, sel, note.trim());
            toast(`${qty} × ${L(item.name)}`, 'info');
            onClose();
          }}>
          {soldOut ? t('common.soldOut') : <>{t('menu.add')} · <span className="tabular">{baht(unit * qty)}</span></>}
        </button>
      </div>
    </Sheet>
  );
}
