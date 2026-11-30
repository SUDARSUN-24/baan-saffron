import { useSyncExternalStore } from 'react';
import type { CartLine, MenuItem, OptionSelection } from '../../../shared/types';
import { PricingError, resolveOptions, unitPrice } from '../../../shared/pricing';
import { storage } from './storage';

/** Per-device, per-table cart in localStorage, shared across tabs via the storage event. */
const listeners = new Set<() => void>();
const cache = new Map<string, CartLine[]>();
const keyFor = (tableId: string) => `bs-cart-${tableId}`;

function read(tableId: string): CartLine[] {
  if (!cache.has(tableId)) cache.set(tableId, storage.getJSON<CartLine[]>(keyFor(tableId), []));
  return cache.get(tableId)!;
}
function write(tableId: string, lines: CartLine[]) {
  cache.set(tableId, lines);
  storage.setJSON(keyFor(tableId), lines);
  listeners.forEach((l) => l());
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key?.startsWith('bs-cart-')) { cache.delete(e.key.slice(8)); listeners.forEach((l) => l()); }
  });
}

const sameSelection = (a: OptionSelection, b: OptionSelection) => {
  const norm = (s: OptionSelection) => JSON.stringify(Object.keys(s).sort().map((k) => [k, [...s[k]].sort()]));
  return norm(a) === norm(b);
};

export const cart = {
  add(tableId: string, itemId: string, qty: number, options: OptionSelection, note?: string) {
    const lines = [...read(tableId)];
    const same = lines.find((l) => l.itemId === itemId && sameSelection(l.options, options) && (l.note ?? '') === (note ?? ''));
    if (same) same.qty = Math.min(20, same.qty + qty);
    else lines.push({ key: crypto.randomUUID?.() ?? String(Math.random()), itemId, qty, options, note: note || undefined });
    write(tableId, lines.map((l) => ({ ...l })));
  },
  setQty(tableId: string, key: string, qty: number) {
    write(tableId, read(tableId).flatMap((l) => (l.key !== key ? [l] : qty <= 0 ? [] : [{ ...l, qty: Math.min(20, qty) }])));
  },
  remove(tableId: string, keys: string[]) {
    write(tableId, read(tableId).filter((l) => !keys.includes(l.key)));
  },
  clear(tableId: string) { write(tableId, []); },
};

export function useCart(tableId: string): CartLine[] {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => read(tableId),
  );
}

export interface PricedCartLine extends CartLine { item: MenuItem | null; unit: number; total: number; problem: 'sold_out' | 'invalid' | null }

/** Price cart lines against the current menu and flag sold-out / changed items. */
export function priceCart(lines: CartLine[], menu: MenuItem[] | undefined): PricedCartLine[] {
  const byId = new Map((menu ?? []).map((m) => [m.id, m]));
  return lines.map((l) => {
    const item = byId.get(l.itemId) ?? null;
    if (!item || item.hidden || !item.available) return { ...l, item, unit: item?.price ?? 0, total: (item?.price ?? 0) * l.qty, problem: 'sold_out' };
    try {
      const unit = unitPrice(item, resolveOptions(item, l.options));
      return { ...l, item, unit, total: unit * l.qty, problem: null };
    } catch (e) {
      if (e instanceof PricingError) return { ...l, item, unit: item.price, total: item.price * l.qty, problem: 'invalid' };
      throw e;
    }
  });
}
