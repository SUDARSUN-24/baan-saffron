export type Lang = 'en' | 'th';
export interface L10n { en: string; th: string }

export interface OptionChoice { id: string; name: L10n; price: number }
export interface OptionGroup {
  id: string;
  name: L10n;
  type: 'single' | 'multi';
  required: boolean;
  choices: OptionChoice[];
}

export interface Category { id: string; name: L10n; emoji: string; sort: number }

export interface MenuItem {
  id: string;
  kind: 'item' | 'combo';
  categoryId: string | null;
  name: L10n;
  desc: L10n;
  price: number;
  veg: boolean;
  spicy: number; // 0-3
  prepMin: number;
  emoji: string;
  color: string; // art tile background
  options: OptionGroup[];
  comboItems: string[];
  /** Original price of a combo's items bought separately */
  compareAt?: number;
  available: boolean;
  hidden: boolean;
  popular: boolean;
  sort: number;
}

export interface MenuResponse { categories: Category[]; items: MenuItem[] }

/** A selection sent by the client: groupId -> choiceIds */
export type OptionSelection = Record<string, string[]>;

export interface CartLine {
  key: string;
  itemId: string;
  qty: number;
  options: OptionSelection;
  note?: string;
}

export interface SelectedOption { groupId: string; groupName: L10n; choiceId: string; name: L10n; price: number }

export type ItemStatus = 'received' | 'preparing' | 'ready' | 'served' | 'cancelled';
export type OrderStatus = ItemStatus;

export interface OrderItem {
  id: string;
  orderId: string;
  itemId: string;
  categoryId: string | null;
  name: L10n;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  options: SelectedOption[];
  combo: L10n[];
  note: string | null;
  status: ItemStatus;
}

export interface Order {
  id: string;
  number: number;
  sessionId: string;
  tableId: string;
  status: OrderStatus;
  rush: boolean;
  note: string | null;
  subtotal: number;
  createdAt: number;
  startedAt: number | null;
  readyAt: number | null;
  servedAt: number | null;
  items: OrderItem[];
}

export interface KitchenOrder extends Order { large: boolean; vip: boolean }

export type CouponKind = 'free_drink' | 'free_dessert' | 'percent' | 'amount';
export interface Coupon {
  id: string;
  sessionId: string;
  source: 'spin' | 'points';
  kind: CouponKind;
  value: number;
  label: L10n;
  used: boolean;
}

export type SessionStatus = 'open' | 'paid' | 'closed';
export interface Session {
  id: string;
  tableId: string;
  status: SessionStatus;
  startedAt: number;
  paidAt: number | null;
  closedAt: number | null;
  points: number;
  spun: boolean;
}

export type CallReason = 'water' | 'cutlery' | 'help' | 'bill';
export interface WaiterCall {
  id: string;
  sessionId: string | null;
  tableId: string;
  reason: CallReason;
  status: 'open' | 'ack' | 'resolved';
  createdAt: number;
  ackAt: number | null;
  resolvedAt: number | null;
}

export type PayMethod = 'promptpay' | 'card';
export interface BillPart {
  id: string;
  billId: string;
  idx: number;
  label: string;
  amount: number;
  units: string[];
  method: PayMethod | null;
  status: 'pending' | 'paid';
  paidAt: number | null;
  cardLast4: string | null;
}

export type SplitMode = 'none' | 'equal' | 'items';
export interface Bill {
  id: string;
  sessionId: string;
  receiptNo: string;
  subtotal: number;
  discount: number;
  couponId: string | null;
  tipPct: number | null;
  tip: number;
  total: number;
  splitMode: SplitMode;
  status: 'open' | 'paid' | 'void';
  createdAt: number;
  paidAt: number | null;
  parts: BillPart[];
}

export interface Review { id: string; sessionId: string; tableId: string; rating: number; comment: string; createdAt: number }

export interface SessionView {
  session: Session;
  orders: Order[];
  calls: WaiterCall[];
  coupons: Coupon[];
  bill: Bill | null;
  review: Review | null;
}

export type TableStatus = 'empty' | 'ordering' | 'waiting' | 'eating' | 'needs_bill' | 'paid';
export interface FloorTable {
  id: string;
  seats: number;
  zone: string;
  status: TableStatus;
  sessionId: string | null;
  since: number | null;
  activeOrders: number;
  openCalls: number;
  total: number;
}

export interface FloorView { tables: FloorTable[]; calls: WaiterCall[]; ready: Order[] }

export interface StatsView {
  range: 'today' | '7d';
  sales: number;
  bills: number;
  orders: number;
  avgOrderValue: number;
  avgPrepMin: number | null;
  tips: number;
  discounts: number;
  topItems: { itemId: string; name: L10n; qty: number; revenue: number }[];
  methods: { method: PayMethod; count: number; amount: number }[];
  hourly: { hour: number; sales: number }[];
  daily: { day: string; sales: number }[];
  rating: { avg: number | null; count: number; latest: Review[] };
  live: { openTables: number; activeOrders: number; openCalls: number };
}

export interface LiveEvent { type: string; tableId?: string; orderId?: string; at: number }
