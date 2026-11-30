-- Baan Saffron schema. All timestamps are epoch milliseconds, all money is whole THB.
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_th TEXT NOT NULL,
  emoji TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'item' CHECK (kind IN ('item', 'combo')),
  category_id TEXT REFERENCES categories(id),
  name_en TEXT NOT NULL,
  name_th TEXT NOT NULL,
  desc_en TEXT NOT NULL DEFAULT '',
  desc_th TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK (price >= 0),
  compare_at INTEGER,
  veg INTEGER NOT NULL DEFAULT 0,
  spicy INTEGER NOT NULL DEFAULT 0,
  prep_min INTEGER NOT NULL DEFAULT 10,
  emoji TEXT NOT NULL DEFAULT '🍽️',
  color TEXT NOT NULL DEFAULT '#E8A33D',
  options_json TEXT NOT NULL DEFAULT '[]',
  combo_items_json TEXT NOT NULL DEFAULT '[]',
  available INTEGER NOT NULL DEFAULT 1,
  hidden INTEGER NOT NULL DEFAULT 0,
  popular INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER
);

CREATE TABLE IF NOT EXISTS tables (
  id TEXT PRIMARY KEY,
  seats INTEGER NOT NULL,
  zone TEXT NOT NULL,
  sort INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  table_id TEXT NOT NULL REFERENCES tables(id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'paid', 'closed')),
  started_at INTEGER NOT NULL,
  paid_at INTEGER,
  closed_at INTEGER,
  points INTEGER NOT NULL DEFAULT 0,
  spun INTEGER NOT NULL DEFAULT 0
);
-- At most one live (open or paid-but-not-reset) session per table: every phone at the table joins it.
CREATE UNIQUE INDEX IF NOT EXISTS sessions_one_live ON sessions(table_id) WHERE status IN ('open', 'paid');

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  number INTEGER NOT NULL,
  session_id TEXT NOT NULL REFERENCES sessions(id),
  table_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received',
  rush INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  subtotal INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  started_at INTEGER,
  ready_at INTEGER,
  served_at INTEGER
);
CREATE INDEX IF NOT EXISTS orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS orders_session ON orders(session_id);
CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  item_id TEXT NOT NULL,
  category_id TEXT,
  name_en TEXT NOT NULL,
  name_th TEXT NOT NULL,
  qty INTEGER NOT NULL,
  unit_price INTEGER NOT NULL,
  line_total INTEGER NOT NULL,
  options_json TEXT NOT NULL DEFAULT '[]',
  combo_json TEXT NOT NULL DEFAULT '[]',
  note TEXT,
  status TEXT NOT NULL DEFAULT 'received'
);
CREATE INDEX IF NOT EXISTS order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS waiter_calls (
  id TEXT PRIMARY KEY,
  session_id TEXT,
  table_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL,
  ack_at INTEGER,
  resolved_at INTEGER
);
CREATE INDEX IF NOT EXISTS waiter_calls_status ON waiter_calls(status);

CREATE TABLE IF NOT EXISTS coupons (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  source TEXT NOT NULL,
  kind TEXT NOT NULL,
  value INTEGER NOT NULL,
  label_en TEXT NOT NULL,
  label_th TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS coupons_session ON coupons(session_id);

CREATE TABLE IF NOT EXISTS bills (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  receipt_no TEXT NOT NULL,
  subtotal INTEGER NOT NULL,
  discount INTEGER NOT NULL DEFAULT 0,
  coupon_id TEXT,
  tip_pct INTEGER,
  tip INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  split_mode TEXT NOT NULL DEFAULT 'none',
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL,
  paid_at INTEGER
);
CREATE INDEX IF NOT EXISTS bills_session ON bills(session_id);
CREATE INDEX IF NOT EXISTS bills_paid ON bills(paid_at);

CREATE TABLE IF NOT EXISTS bill_parts (
  id TEXT PRIMARY KEY,
  bill_id TEXT NOT NULL REFERENCES bills(id),
  idx INTEGER NOT NULL,
  label TEXT NOT NULL,
  amount INTEGER NOT NULL,
  units_json TEXT NOT NULL DEFAULT '[]',
  method TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  paid_at INTEGER,
  card_last4 TEXT
);
CREATE INDEX IF NOT EXISTS bill_parts_bill ON bill_parts(bill_id);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE,
  table_id TEXT NOT NULL,
  rating INTEGER NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
