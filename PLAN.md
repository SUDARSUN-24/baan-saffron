# Baan Saffron — build plan

## Architecture
- **web/** React + Vite + TypeScript + Tailwind v4 → Cloudflare Pages (`baan-saffron.pages.dev`)
- **api/** Hono Worker → `baan-saffron-api.<subdomain>.workers.dev`
  - D1 (`baan-saffron-db`) for all data, migrations in `api/migrations`
  - Durable Object `LiveHub` (SQLite-backed class → Workers Free plan), WebSocket Hibernation API.
    One hub for the restaurant; sockets are tagged by channel (`table:T3`, `kitchen`, `staff`, `admin`).
    Every mutation → Worker → `hub.broadcast(channels, event)` → clients refetch.
  - Cron (04:00 Bangkok) reseeds the demo.
- **shared/** pricing, coupons, bill split, timer thresholds — imported by both sides; server is authoritative.
- Realtime client abstraction: `createRealtime()` → WebSocket transport, auto-falls back to 3 s polling.

## DB schema
categories · menu_items (kind item|combo, options_json, combo_items_json, available, hidden) · tables ·
sessions (one open per table) · orders · order_items (per-item status) · waiter_calls · coupons ·
bills · bill_parts (split shares, each paid separately) · reviews

## Routes
Web: `/` landing · `/t/:tableId` customer · `/kitchen` · `/staff` · `/admin` · `/pay/:partId` (QR scan) ·
`/receipt/:sessionId` · `/review/:sessionId`

API (prefix `/api`): menu, config, table session, orders, calls, spin, redeem, bill, pay, receipt, review,
kitchen, floor, admin stats/menu/reset, `live` (WebSocket). Staff routes need `x-pin`.

## PINs (demo)
Kitchen 1111 · Staff 2222 · Admin 9999 (admin PIN opens everything)
