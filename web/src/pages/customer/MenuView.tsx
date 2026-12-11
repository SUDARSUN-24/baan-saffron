import { useEffect, useMemo, useState } from 'react';
import type { MenuItem, OptionSelection } from '../../lib/types-extra';
import { defaultSelection, resolveOptions, unitPrice } from '../../../../shared/pricing';
import { useLang } from '../../lib/i18n';
import { cart } from '../../lib/cart';
import { baht, cx } from '../../lib/format';
import { Check, Layers, Leaf, Minus, Plus, Search, Star, Timer } from 'lucide-react';
import { FlowerBand, FoodArt, Sheet, Spicy, Spinner, useToast } from '../../components/ui';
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
        <section className="mb-5 overflow-hidden rounded-[1.6rem] border-[5px] border-cobalt bg-jade shadow-soft">
          <FlowerBand petal="#C8322B" leaf="#1F3F8F" centre="#F2B43C" className="mt-2 opacity-70" />
          <div className="px-5 pt-2 pb-5 text-navy">
            <p className="text-sm font-semibold">{t('menu.hello')}</p>
            <h1 className="font-display text-[2.1rem] leading-tight font-semibold">Baan Saffron</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-navy/85">{t('menu.helloSub')}</p>
          </div>
        </section>
      )}

      <div className="relative">
        <input
          type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('menu.search')}
          className="input rounded-full !pl-11" aria-label={t('menu.search')}
        />
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted" aria-hidden />
      </div>

      <div className="no-scrollbar sticky top-[4.55rem] z-20 -mx-4 mt-3 flex gap-2 overflow-x-auto bg-porcelain px-4 py-2.5">
        <button className="chip" aria-pressed={veg} onClick={() => setVeg((v) => !v)}><Leaf className="size-3.5" aria-hidden /> {t('menu.vegOnly')}</button>
        <span className="my-1 w-px shrink-0 bg-line" />
        {combos.length > 0 && <button className="chip" aria-pressed={cat === 'combos'} onClick={() => jump('combos')}><Layers className="size-3.5" aria-hidden /> {t('menu.combos')}</button>}
        {sections.map(({ c }) => (
          <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => jump(c.id)}>{L(c.name)}</button>
        ))}
      </div>

      {combos.length > 0 && (
        <section id="sec-combos" className="scroll-mt-32 pt-4">
          <h2 className="mb-3 font-display text-2xl font-semibold">{t('menu.combos')}</h2>
          <div className="no-scrollbar stagger -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pt-1 pb-3">
            {combos.map((m, i) => (
              <button key={m.id} onClick={() => m.available && setSelected(m)} disabled={!m.available} style={{ ['--i' as string]: i }}
                className="card lift group w-64 shrink-0 snap-start overflow-hidden text-left active:translate-y-px disabled:opacity-60">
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
          <ul className="stagger space-y-3">
            {items.map((m, i) => <ItemRow key={m.id} item={m} index={i} onOpen={() => setSelected(m)} />)}
          </ul>
        </section>
      ))}

      {!combos.length && !sections.length && <p className="py-16 text-center text-muted">{t('menu.noResults')}</p>}

      <ItemSheet item={selected} onClose={() => setSelected(null)} tableId={tableId} />
    </div>
  );
}

function ItemRow({ item, index, onOpen }: { item: MenuItem; index: number; onOpen: () => void }) {
  const { t, L, lang } = useLang();
  const sold = !item.available;
  return (
    <li style={{ ['--i' as string]: index }}>
      <button onClick={onOpen} disabled={sold}
        className={cx('card group flex w-full gap-3 p-3 text-left transition hover:border-cobalt/40 active:translate-y-px', sold && 'opacity-55')}>
        <FoodArt item={item} className={cx('size-24 rounded-2xl', sold && 'grayscale')} />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start gap-2">
            <p className="flex-1 leading-tight font-semibold">{L(item.name)}</p>
            {item.popular && !sold && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-marigold-soft px-2 py-0.5 text-[0.68rem] font-semibold text-navy"><Star className="size-3 fill-marigold text-saffron-deep" aria-hidden /> {t('common.popular')}</span>}
          </div>
          <p className="text-xs text-muted">{lang === 'en' ? item.name.th : item.name.en}</p>
          <p className="mt-1 line-clamp-2 text-xs leading-snug text-cocoa">{L(item.desc)}</p>
          <div className="mt-auto flex items-center gap-2 pt-2">
            <span className="font-semibold tabular">{baht(item.price)}</span>
            {item.veg && <span className="grid size-5 place-items-center rounded-full bg-leaf-soft text-leaf" title={t('common.veg')} aria-label={t('common.veg')}><Leaf className="size-3" aria-hidden /></span>}
            <Spicy level={item.spicy} className="whitespace-nowrap" />
            <span className="inline-flex items-center gap-0.5 text-[0.72rem] whitespace-nowrap text-muted"><Timer className="size-3" aria-hidden /> {item.prepMin}′</span>
            <span className="ml-auto">
              {sold
                ? <span className="rounded-full bg-navy px-2.5 py-1 text-xs font-semibold text-white">{t('common.soldOut')}</span>
                : <span className="grid size-9 place-items-center rounded-full bg-tomato text-white shadow-[inset_0_1px_0_rgb(255_255_255/.3),0_4px_10px_-4px_rgb(161_39_31/.8)] transition group-hover:bg-chili-deep" aria-hidden><Plus className="size-4.5" strokeWidth={2.5} /></span>}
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
      <div className="-mx-5 -mt-12 mb-4 overflow-hidden">
        <FoodArt item={item} size="xl" className="h-56" />
      </div>
      <h2 className="font-display text-[1.75rem] leading-tight font-semibold">{L(item.name)}</h2>
      <p className="text-sm text-muted">{lang === 'en' ? item.name.th : item.name.en}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        {item.veg && <span className="inline-flex items-center gap-1 rounded-full bg-leaf-soft px-2 py-0.5 font-semibold text-leaf"><Leaf className="size-3" aria-hidden /> {t('common.veg')}</span>}
        <Spicy level={item.spicy} />
        <span className="inline-flex items-center gap-1 text-muted"><Timer className="size-3.5" aria-hidden /> {t('menu.prep')} {item.prepMin} {t('common.min')}</span>
      </div>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-cocoa">{L(item.desc)}</p>

      {comboNames.length > 0 && (
        <div className="mt-4 rounded-2xl bg-sand p-3">
          <p className="mb-2 text-sm font-semibold text-cocoa">{t('menu.includes')}</p>
          <ul className="space-y-1.5">
            {comboNames.map((m, i) => <li key={i} className="flex items-center gap-2 text-sm font-semibold"><FoodArt item={m} size="sm" className="size-7 rounded-full" />{L(m.name)}</li>)}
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
                  {g.type === 'multi' && (on ? <Check className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />)}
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
          <button className="grid size-10 place-items-center rounded-full transition hover:bg-white" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Less"><Minus className="size-4.5" aria-hidden /></button>
          <span className="w-8 text-center text-lg font-semibold tabular" aria-live="polite">{qty}</span>
          <button className="grid size-10 place-items-center rounded-full transition hover:bg-white" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="More"><Plus className="size-4.5" aria-hidden /></button>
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
