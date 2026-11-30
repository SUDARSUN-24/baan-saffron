import { describe, expect, it } from 'vitest';
import { computeTotals, couponDiscount, defaultSelection, PricingError, resolveOptions, splitByItems, splitEqual, unitsOf, unitPrice } from './pricing';
import type { MenuItem } from './types';

const curry: MenuItem = {
  id: 'curry', kind: 'item', categoryId: 'curries', name: { en: 'Curry', th: 'แกง' }, desc: { en: '', th: '' },
  price: 200, veg: false, spicy: 1, prepMin: 10, emoji: '', color: '', comboItems: [], available: true, hidden: false, popular: false, sort: 0,
  options: [
    { id: 'spice', name: { en: 'Spice', th: '' }, type: 'single', required: true, choices: [{ id: 'mild', name: { en: 'Mild', th: '' }, price: 0 }, { id: 'hot', name: { en: 'Hot', th: '' }, price: 0 }] },
    { id: 'size', name: { en: 'Size', th: '' }, type: 'single', required: true, choices: [{ id: 'reg', name: { en: 'Reg', th: '' }, price: 0 }, { id: 'lg', name: { en: 'Large', th: '' }, price: 60 }] },
    { id: 'add', name: { en: 'Add', th: '' }, type: 'multi', required: false, choices: [{ id: 'naan', name: { en: 'Naan', th: '' }, price: 49 }, { id: 'rice', name: { en: 'Rice', th: '' }, price: 29 }] },
  ],
};

const line = (id: string, unit: number, qty: number, categoryId = 'curries') => ({ id, categoryId, qty, unitPrice: unit, lineTotal: unit * qty, status: 'received' as const });

describe('options', () => {
  it('prices required + add-on choices', () => {
    const opts = resolveOptions(curry, { spice: ['hot'], size: ['lg'], add: ['naan', 'rice'] });
    expect(unitPrice(curry, opts)).toBe(200 + 60 + 49 + 29);
  });
  it('defaults pick the first required choice', () => {
    expect(defaultSelection(curry)).toEqual({ spice: ['mild'], size: ['reg'] });
  });
  it('rejects missing required, two singles, unknown choices', () => {
    expect(() => resolveOptions(curry, { spice: ['hot'] })).toThrow(PricingError);
    expect(() => resolveOptions(curry, { spice: ['hot', 'mild'], size: ['reg'] })).toThrow(PricingError);
    expect(() => resolveOptions(curry, { spice: ['lava'], size: ['reg'] })).toThrow(PricingError);
    expect(() => resolveOptions(curry, { spice: ['hot'], size: ['reg'], bogus: [] })).toThrow(PricingError);
  });
});

describe('coupons', () => {
  const lines = [line('a', 250, 2), line('b', 89, 1, 'drinks'), line('c', 109, 1, 'drinks'), line('d', 129, 1, 'desserts')];
  it('free drink takes the priciest drink, capped', () => {
    expect(couponDiscount({ kind: 'free_drink', value: 110 }, lines)).toBe(109);
    expect(couponDiscount({ kind: 'free_drink', value: 100 }, lines)).toBe(100);
  });
  it('free drink with no drinks is worth nothing', () => {
    expect(couponDiscount({ kind: 'free_drink', value: 110 }, [line('a', 250, 1)])).toBe(0);
  });
  it('percent and amount never exceed the subtotal', () => {
    expect(couponDiscount({ kind: 'percent', value: 10 }, lines)).toBe(Math.round(827 * 0.1));
    expect(couponDiscount({ kind: 'amount', value: 5000 }, lines)).toBe(827);
  });
  it('ignores cancelled lines', () => {
    expect(couponDiscount({ kind: 'free_dessert', value: 150 }, [{ ...line('d', 129, 1, 'desserts'), status: 'cancelled' }])).toBe(0);
  });
});

describe('totals', () => {
  it('tip is on the discounted amount', () => {
    const t = computeTotals([line('a', 500, 2)], { kind: 'amount', value: 100 }, { pct: 10 });
    expect(t).toMatchObject({ subtotal: 1000, discount: 100, tip: 90, total: 990 });
    expect(t.vatIncluded).toBe(Math.round(900 * 7 / 107));
  });
  it('custom tip amount', () => {
    expect(computeTotals([line('a', 100, 1)], null, { amount: 25 }).total).toBe(125);
    expect(() => computeTotals([line('a', 100, 1)], null, { amount: -1 })).toThrow(PricingError);
    expect(() => computeTotals([line('a', 100, 1)], null, { pct: 50 })).toThrow(PricingError);
  });
});

describe('splits', () => {
  it('equal split adds up', () => {
    expect(splitEqual(1001, 3)).toEqual([334, 334, 333]);
    expect(splitEqual(10, 1)).toEqual([10]);
    expect(() => splitEqual(10, 0)).toThrow(PricingError);
  });
  it('by-items split shares discount and tip and adds up exactly', () => {
    const lines = [line('a', 333, 2), line('b', 101, 1)];
    const totals = computeTotals(lines, { kind: 'percent', value: 10 }, { pct: 7 });
    const units = unitsOf(lines);
    expect(units.map((u) => u.key)).toEqual(['a:0', 'a:1', 'b:0']);
    const parts = splitByItems(units, { 'a:0': 0, 'a:1': 1, 'b:0': 2 }, 3, totals);
    expect(parts.reduce((s, p) => s + p.amount, 0)).toBe(totals.total);
    expect(parts[2].units).toEqual(['b:0']);
  });
  it('by-items split rejects unassigned units and empty people', () => {
    const lines = [line('a', 100, 2)];
    const totals = computeTotals(lines, null, { pct: 0 });
    expect(() => splitByItems(unitsOf(lines), { 'a:0': 0 }, 2, totals)).toThrow(PricingError);
    expect(() => splitByItems(unitsOf(lines), { 'a:0': 0, 'a:1': 0 }, 2, totals)).toThrow(PricingError);
  });
});
