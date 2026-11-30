# Baan Saffron · Restaurant OS

A complete, **live** cloud restaurant ordering and management system for a fictional Thai–Indian restaurant in Bangkok.
Guests scan a table QR code and order from their phone, the kitchen and waiters see it instantly, and the owner sees the numbers. Everything runs on Cloudflare's free tier, with mock payments only.

**Live demo → https://baan-saffron.pages.dev**
API → https://baan-saffron-api.baan-saffron.workers.dev/api/health

| Screen | URL | Demo PIN |
|---|---|---|
| Landing + walkthrough | [/](https://baan-saffron.pages.dev/) | — |
| Guest at Table 3 | [/t/T3](https://baan-saffron.pages.dev/t/T3) (any of T1–T10) | — |
| Kitchen display | [/kitchen](https://baan-saffron.pages.dev/kitchen) | `1111` |
| Waiter floor | [/staff](https://baan-saffron.pages.dev/staff) | `2222` |
| Owner dashboard | [/admin](https://baan-saffron.pages.dev/admin) | `9999` (opens every screen) |
| Guest + kitchen side by side | [/demo](https://baan-saffron.pages.dev/demo) | unlocked for presenting |

Test card `4242 4242 4242 4242` (any future date, any CVC). `4000 0000 0000 0002` is declined on purpose.
The demo data reseeds every night at 04:00 Bangkok time; the owner can also reset it on demand.

![Landing page](docs/screenshots/landing.png)

![Guest phone and kitchen display side by side](docs/screenshots/demo.png)

| Guest menu | Split bill | Mock PromptPay | Receipt |
|---|---|---|---|
| ![Guest menu](docs/screenshots/guest-menu.png) | ![Split bill](docs/screenshots/bill-split.png) | ![PromptPay QR](docs/screenshots/pay-promptpay.png) | ![Receipt](docs/screenshots/receipt.png) |

| Owner dashboard | Waiter floor |
|---|---|
| ![Owner dashboard](docs/screenshots/admin-overview.png) | ![Waiter floor](docs/screenshots/staff.png) |

## Features

### Guest app (`/t/:tableId`, mobile-first)
- Bilingual menu (English / ไทย toggle): 25 dishes in 5 categories plus 3 combo deals, with search, a veg filter, spice and veg tags, prep times and generated dish illustrations (no photos)
- Options with server-side validation: spice level, size and add-ons; required groups are enforced
- Cart per phone; sent orders are **shared by every phone at the table** and survive a refresh
- Add more rounds to the same table session at any time
- Live tracker: Received → Preparing → Ready → Served
- **While you wait**: Wi-Fi card (tap to copy), two in-house games (Spice Match memory game, tic-tac-toe vs the chef), points (1 per ฿10) and a once-per-visit **prize wheel**. The server picks the prize; the wheel only animates to it.
- **Call a waiter** (water / cutlery / help / bill), with duplicate calls folded together
- **Checkout**: apply a reward, tip 0/5/10/custom %, split **equally** (2–8 people) or **by items** (each person taps their dishes), then pay each share separately
- **Mock PromptPay QR** with amount and a 5-minute countdown. Scan it with a second phone or tap *Simulate payment*. There's also a **mock card form**. Both are labelled *Demo mode — no real payment*.
- Printable receipt (Save as PDF from the browser), *Email me my receipt* preview with a `mailto:` link, and a mock review page

### Kitchen display (`/kitchen`, dark, high contrast)
- Live tickets in three lanes (New / Cooking / Ready for pickup) with table, items, options, notes and time placed
- Elapsed timers turn **yellow after 10 min** and **red after 15 min** (`KITCHEN_WARN_MIN` / `KITCHEN_LATE_MIN` in `shared/config.ts`)
- Priority tags *Rush* (staff toggle), *Large order* (6+ portions) and *VIP / Reward*; sort oldest-first or priority-first
- Per-item and per-order status buttons, and a chime when a new order lands

### Waiter floor (`/staff`)
- Floor plan of T1–T10 by zone, each table showing *empty, ordering, waiting for food, eating, needs bill* or *paid*
- Live waiter calls with *On my way* / *Done*, and a ready-to-serve list → *Mark served*
- Reset a table when guests leave (unserved orders are cancelled after a confirmation)

### Owner dashboard (`/admin`)
- Today / 7-day: sales, orders, average bill, average kitchen prep time, tips, rewards given, rating
- Charts: sales by hour/day (with a table view), top items, payment-method split, latest reviews
- Menu editor: add or edit dishes in both languages. The **Available / Sold out** toggle shows up on guest phones instantly; a sold-out dish already in a cart blocks checkout until it's removed.
- Printable QR codes for every table, pointing at the live `/t/:tableId` URL
- *Reset demo data*: reseeds a fresh week of history plus a busy floor

## Architecture

```mermaid
flowchart LR
  subgraph Browsers
    G["📱 Guest phones<br/>/t/:tableId"]
    K["🔥 Kitchen<br/>/kitchen"]
    S["🛎️ Waiter<br/>/staff"]
    A["📊 Owner<br/>/admin"]
  end
  P["Cloudflare Pages<br/>React + Vite SPA"]
  W["Cloudflare Worker<br/>Hono REST API<br/>prices · rules · PINs"]
  D[("D1 (SQLite)<br/>menu · sessions · orders<br/>bills · reviews")]
  H["Durable Object LiveHub<br/>WebSocket hibernation<br/>channels: table:T3, kitchen, staff, admin"]
  C["Cron 04:00 BKK<br/>reseed demo"]

  P -. serves app .-> G & K & S & A
  G & K & S & A -- "fetch /api/*" --> W
  W -- SQL --> D
  W -- "broadcast(channels, event)" --> H
  H -- "push event → screen refetches" --> G & K & S & A
  C --> W
```

**How an order flows:** the guest's phone sends `{ itemId, qty, options }` lines only. The Worker reloads the items from D1, validates the options and **computes every price itself** (client prices are ignored), writes the order in one batch and calls `LiveHub.broadcast(['kitchen','staff','admin','table:T3'])`. Each screen gets a tiny event and refetches its view, so there is one source of truth and no state to keep in sync.

**Realtime with a fallback:** `web/src/lib/realtime.ts` exposes one `useLive(channels, onEvent)` hook with two transports. It tries a WebSocket to the Durable Object first. If that can't connect, or while it is reconnecting, it **polls every 3 s** and the screens refetch on each tick. Setting `VITE_REALTIME=poll` forces polling. The badge in each header shows which one is active (green *Live* / amber *Polling*). Durable Objects with SQLite storage are available on the Workers Free plan, and the hub uses the hibernation API, so idle sockets cost nothing.

**Shared logic:** `shared/` holds types, config and the pricing maths (option resolution, coupons, tips, VAT-inclusive totals, equal and by-item splits with whole-baht rounding where the shares always add up to the total). The API and the UI import the same code, and unit tests cover it.

### Data model (D1)
`categories` · `menu_items` (items and combos, options as JSON, `available`, `hidden`) · `tables` · `sessions` (one open session per table) · `orders` · `order_items` (per-item kitchen status) · `waiter_calls` · `coupons` (spin and points rewards) · `bills` · `bill_parts` (one row per person in a split, each paid separately) · `reviews` · `meta`
All money is whole THB and all times are epoch ms; Bangkok is UTC+7 with no daylight saving. See `api/migrations/0001_init.sql`.

### API (`/api`)
| Who | Routes |
|---|---|
| Guests | `GET /menu` · `POST /tables/:id/session` · `GET /sessions/:sid` · `POST /sessions/:sid/orders` · `…/calls` · `…/spin` · `…/redeem` · `…/bill` · `…/review` · `GET/POST /pay/:partId` |
| Kitchen (`x-pin`) | `GET /kitchen/orders` · `PATCH /kitchen/orders/:id` (status, rush) · `PATCH /kitchen/items/:id` |
| Staff (`x-pin`) | `GET /staff/floor` · `PATCH /staff/calls/:id` · `POST /staff/orders/:id/serve` · `POST /staff/tables/:id/reset` |
| Owner (`x-pin`) | `GET /admin/stats?range=today\|7d` · `GET/POST/PATCH /admin/menu` · `POST /admin/reset` |
| Realtime | `GET /live?channels=kitchen,staff` (WebSocket upgrade) |

### Edge cases handled
- A dish that sells out while in someone's cart: flagged in the cart, and the server refuses the order (`409 sold_out`)
- Empty cart, invalid or missing required options, absurd quantities: all rejected server-side
- Refresh mid-meal, or a second phone at the same table: both join the same session from the server
- Ordering more while the bill is being paid: locked until the bill is paid or changed
- More food added after a split was made: the old bill is voided and guests are asked to re-split
- Paying the same share twice, a declined test card, an expired PromptPay QR (generate a new one)
- Double spins, duplicate waiter calls, a wrong or missing PIN (`401`, and the screen locks again)

## Project structure
```
api/      Hono Worker: src/index.ts (routes), db.ts (queries), hub.ts (Durable Object), seed.ts, migrations/
web/      React 19 + Vite + Tailwind v4: pages/ (customer, Kitchen, Staff, Admin, Landing, Receipt…), lib/ (api, realtime, i18n, cart)
shared/   types.ts, config.ts, pricing.ts (+ pricing.test.ts), used by both sides
scripts/  smoke.mjs (API end-to-end), e2e-ui.mjs (browser end-to-end)
```

## Run it locally
Needs Node 22+. No accounts or API keys are needed for local dev.

```bash
npm install
cd api && npx wrangler d1 migrations apply baan-saffron-db --local && cd ..
npm run dev:api          # Worker + D1 + Durable Object on http://127.0.0.1:8787
npm run dev:web          # Vite on http://127.0.0.1:5173 (talks to the local API)
curl -X POST http://127.0.0.1:8787/api/admin/reset -H "x-pin: 9999"   # seed demo data
```

### Tests
```bash
npm test                 # unit tests: pricing, coupons, tips, bill splits (Vitest)
npm run typecheck        # API and web
npm run smoke            # 25 API checks incl. WebSocket events, against the local API
npm run e2e              # drives the real UI in headless Chrome: order → kitchen → serve → spin → split → pay → receipt
npm run smoke:live       # same API checks against production (then reset the demo)
```

## Deploy (Cloudflare)
```bash
npx wrangler login
npx wrangler d1 create baan-saffron-db        # put the id in api/wrangler.jsonc
npm run db:migrate                            # migrations on the remote D1
npm run db:seed                               # seed the remote D1
npm run deploy:api                            # Worker + Durable Object + nightly cron
npm run deploy:web                            # build with web/.env.production → Pages
```
The first deploy on a new account also needs a workers.dev subdomain (Dashboard → Workers & Pages). The web build reads the API URL from `web/.env.production`.

## 2-minute demo script
1. **(0:00) The pitch.** Open the [landing page](https://baan-saffron.pages.dev): *"A restaurant runs on four screens: guest, kitchen, waiter, owner. This is all of them, live on Cloudflare's edge, with no paid services."*
2. **(0:15) Order.** Click **Watch an order flow live**. On the phone, search "butter", open *Butter Chicken Panang*, pick **Thai hot** and **Large**, add a *Mango Lassi* and **Send to kitchen**. *"The phone only sends item IDs and options; the server prices everything."*
3. **(0:40) Kitchen.** The ticket pops into *New* on the right, with a chime if Sound is on. Tap **Start** and the phone's tracker moves to *Preparing* by itself. Tap **Ready**. *"That's a WebSocket push from a Durable Object; if sockets are blocked it falls back to polling every 3 seconds."*
4. **(1:00) Waiter.** Switch the right pane to **Waiter**. On the phone press **Call a waiter → Water** and it appears instantly. **Mark served**.
5. **(1:15) While you wait.** On the phone, **Spin the wheel** and win a coupon. Show the memory game for two seconds.
6. **(1:30) Pay.** Go to **Bill**, apply the coupon, tip 10 %, **Split equally** between 2. Pay person 1 with the **PromptPay QR → Simulate payment** and person 2 with **card 4242…**. Open the **receipt** and point out both payments.
7. **(1:50) Owner.** Switch to **Owner**: today's sales and the new review are already there. Open **Menu**, flip a dish to **Sold out**, and it greys out on the phone. *"Thanks!"*

## Design decisions
- **The server is the authority** for prices, coupons, splits and the prize wheel; the client is just a view. The same `shared/pricing.ts` runs on both sides, so what the guest sees matches what they're charged.
- **Events carry no data.** Screens refetch after an event, so a missed or out-of-order event can never corrupt a view, and polling is a drop-in replacement.
- **One Durable Object per restaurant**, with sockets tagged by channel. This is plenty for a single venue; a chain would get one hub per branch.
- **Demo-friendly seed:** history is generated relative to "now", so the dashboard always has a believable week and a busy floor, and the nightly cron keeps the public demo clean.

## What's mocked, and what I'd change for production
- **Payments are simulated.** The PromptPay QR encodes a link to this demo's `/pay/:id` page rather than a real EMVCo PromptPay payload, so no banking app can pay it. Real payments would go through a gateway such as Omise or 2C2P, confirmed by webhooks.
- **Email is a preview plus `mailto:`**; there's no mail service. The PDF receipt uses the browser's *Save as PDF*.
- **PINs are demo-grade.** They're public, stored as Worker vars and sent as a header. A real deployment would use staff accounts with sessions (e.g. Cloudflare Access) and rate limiting.
- **Dish art** is generated (emoji on a gradient plate) to avoid copyrighted photos.
- **Single restaurant, single currency.** Multi-branch and inventory are out of scope.

All brand names, addresses and data are fictional.
