import type { Coupon, MenuItem, OptionSelection, OrderItem, SelectedOption } from './types';

export class PricingError extends Error {}

/** Resolve a client option selection against the menu item; throws on invalid choices. */
export function resolveOptions(item: MenuItem, sel: OptionSelection = {}): SelectedOption[] {
  const out: SelectedOption[] = [];
  for (const group of item.options) {
    const picked = (sel[group.id] ?? []).filter((v, i, a) => a.indexOf(v) === i);
    if (group.type === 'single' && picked.length > 1) throw new PricingError(`Pick one ${group.name.en}`);
    if (group.required && picked.length === 0) throw new PricingError(`${group.name.en} is required for ${item.name.en}`);
    for (const choiceId of picked) {
      const choice = group.choices.find((c) => c.id === choiceId);
      if (!choice) throw new PricingError(`Unknown option ${choiceId}`);
      out.push({ groupId: group.id, groupName: group.name, choiceId, name: choice.name, price: choice.price });
    }
  }
  for (const key of Object.keys(sel)) {
    if (!item.options.some((g) => g.id === key)) throw new PricingError(`Unknown option group ${key}`);
  }
  return out;
}

/** Default selection: first choice of every required single group. */
export function defaultSelection(item: MenuItem): OptionSelection {
  const sel: OptionSelection = {};
  for (const g of item.options) if (g.required && g.type === 'single' && g.choices[0]) sel[g.id] = [g.choices[0].id];
  return sel;
}

export function unitPrice(item: MenuItem, options: SelectedOption[]): number {
  return item.price + options.reduce((s, o) => s + o.price, 0);
}

type PricedLine = Pick<OrderItem, 'id' | 'categoryId' | 'qty' | 'unitPrice' | 'lineTotal' | 'status'>;

export function subtotalOf(lines: PricedLine[]): number {
  return lines.filter((l) => l.status !== 'cancelled').reduce((s, l) => s + l.lineTotal, 0);
}

/** Discount a coupon gives on these lines (never more than the subtotal). */
export function couponDiscount(coupon: Pick<Coupon, 'kind' | 'value'> | null | undefined, lines: PricedLine[]): number {
  if (!coupon) return 0;
  const live = lines.filter((l) => l.status !== 'cancelled');
  const subtotal = subtotalOf(live);
  let d = 0;
  switch (coupon.kind) {
    case 'percent':
      d = Math.round((subtotal * coupon.value) / 100);
      break;
    case 'amount':
      d = coupon.value;
      break;
    case 'free_drink':
    case 'free_dessert': {
      const cat = coupon.kind === 'free_drink' ? 'drinks' : 'desserts';
      const best = Math.max(0, ...live.filter((l) => l.categoryId === cat).map((l) => l.unitPrice));
      d = Math.min(best, coupon.value);
      break;
    }
  }
  return Math.max(0, Math.min(d, subtotal));
}

export type TipInput = { pct: number } | { amount: number };

export interface BillTotals { subtotal: number; discount: number; tip: number; tipPct: number | null; total: number; vatIncluded: number }

export function computeTotals(lines: PricedLine[], coupon: Pick<Coupon, 'kind' | 'value'> | null, tip: TipInput): BillTotals {
  const subtotal = subtotalOf(lines);
  const discount = couponDiscount(coupon, lines);
  const base = subtotal - discount;
  let tipAmount: number;
  let tipPct: number | null = null;
  if ('pct' in tip) {
    if (!(tip.pct >= 0 && tip.pct <= 30)) throw new PricingError('Tip must be between 0 and 30%');
    tipPct = tip.pct;
    tipAmount = Math.round((base * tip.pct) / 100);
  } else {
    if (!(Number.isInteger(tip.amount) && tip.amount >= 0 && tip.amount <= Math.max(1000, base))) throw new PricingError('Invalid tip amount');
    tipAmount = tip.amount;
  }
  // Menu prices include 7% VAT; show the included part on the receipt.
  const vatIncluded = Math.round((base * 7) / 107);
  return { subtotal, discount, tip: tipAmount, tipPct, total: base + tipAmount, vatIncluded };
}

/** Split an amount into n parts that add up exactly (earlier parts take the leftover baht). */
export function splitEqual(total: number, n: number): number[] {
  if (!(Number.isInteger(n) && n >= 1)) throw new PricingError('Invalid number of people');
  const base = Math.floor(total / n);
  const rest = total - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < rest ? 1 : 0));
}

/** One "unit" = one portion of an order line, so qty 2 can be split between two people. */
export interface Unit { key: string; orderItemId: string; amount: number }
export function unitsOf(lines: PricedLine[]): Unit[] {
  const units: Unit[] = [];
  for (const l of lines) {
    if (l.status === 'cancelled') continue;
    for (let k = 0; k < l.qty; k++) units.push({ key: `${l.id}:${k}`, orderItemId: l.id, amount: l.unitPrice });
  }
  return units;
}

/**
 * Split by items: each unit goes to a person; discount and tip are shared in proportion
 * to what each person ordered. Parts always add up to the bill total exactly.
 */
export function splitByItems(units: Unit[], assign: Record<string, number>, people: number, totals: Pick<BillTotals, 'subtotal' | 'discount' | 'tip' | 'total'>): { amount: number; units: string[] }[] {
  if (!(Number.isInteger(people) && people >= 2)) throw new PricingError('Split by items needs at least 2 people');
  const parts = Array.from({ length: people }, () => ({ sum: 0, units: [] as string[] }));
  for (const u of units) {
    const p = assign[u.key];
    if (!(Number.isInteger(p) && p >= 0 && p < people)) throw new PricingError('Every item must be assigned to someone');
    parts[p].sum += u.amount;
    parts[p].units.push(u.key);
  }
  if (parts.some((p) => p.units.length === 0)) throw new PricingError('Each person needs at least one item');
  const amounts = parts.map((p) => {
    const share = totals.subtotal ? p.sum / totals.subtotal : 0;
    return Math.round(p.sum - totals.discount * share + totals.tip * share);
  });
  const drift = totals.total - amounts.reduce((s, a) => s + a, 0);
  amounts[amounts.length - 1] += drift;
  return parts.map((p, i) => ({ amount: amounts[i], units: p.units }));
}

export function pointsFor(amount: number, bahtPerPoint: number): number {
  return Math.floor(amount / bahtPerPoint);
}
