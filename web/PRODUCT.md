# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences, weighted equally (confirmed 2026-12-10):

- **Employers and recruiters** looking at the author's portfolio. They open the live demo on a laptop, often between other tabs, and judge in a minute or two whether the engineering and product thinking are real: realtime sync, the bilingual UI, payments flow, owner analytics.
- **Restaurant owners and operators** judging whether this could run their room: a believable product that a Bangkok restaurant could put on its tables tomorrow.

Inside the product, the demo plays four roles: a guest at the table (phone, one hand, often in a noisy dining room), a cook at the kitchen display (wall tablet, glanced at from a distance with busy hands), a waiter on the floor (phone or tablet, moving), and the owner (laptop, end of day).

## Product Purpose

Baan Saffron is a complete, live restaurant ordering and management system for a fictional Thai–Indian restaurant in Bangkok. Guests scan a table QR code and order from their phone. The kitchen and the waiters see it instantly, the table pays (split, tip, mock PromptPay or card), and the owner sees the sale land. Success means a first-time visitor understands within seconds that every screen is live and connected, then tries it.

## Positioning

The proof is live and interlocking: one order visibly travels guest phone → kitchen ticket → waiter floor → bill → owner dashboard, in real time, across separate devices, on Cloudflare's free tier. A static template or a single-screen demo cannot show this.

## Operating Context

- Entry points: the landing page `/`, the split demo `/demo` (guest phone + staff screen side by side, a guided tour), a guest table `/t/T1`–`/t/T10`, the kitchen `/kitchen`, the floor `/staff`, the owner `/admin`. Staff screens use demo PINs (1111 / 2222 / 9999).
- Thai dining rituals: sharing dishes for the whole table, calling a waiter, paying with PromptPay QR, splitting the bill.
- The demo data reseeds itself so the floor always looks mid-service.

## Capabilities and Constraints

- Stack: React 19 + Vite + Tailwind v4 (web), Hono on Cloudflare Workers + D1 + a Durable Object for WebSockets (api). Free tier only; no paid services.
- Bilingual: every screen is English and ไทย (a binding commitment). Thai text needs room (taller line height, longer strings).
- All payments are mock and must stay labelled "Demo mode — no real payment".
- Dishes have no photographs. The current generated "food art" is emoji on a gradient plate. Any new dish imagery must be authored or freely licensed.
- Features (games, prize wheel, split bill, receipts, reviews, menu editing, QR printing) stay. This redesign is visual only *(inferred from the request; not explicitly confirmed)*.

## Brand Commitments

- Bilingual EN / ไทย on every screen (confirmed binding).
- The name "Baan Saffron" and the live URL baan-saffron.pages.dev are in use *(the user did not mark the name or logo as fixed; a new identity is allowed)*.
- The new look may replace the current one entirely (confirmed: "full new identity"), as long as it still feels like a real Bangkok restaurant.

## Evidence on Hand

- A real, working live demo with seeded synthetic data (orders, reviews, a week of sales). The demo data is synthetic and must stay labelled as demo.
- Menu content: 25 dishes in 5 categories plus 3 combos, bilingual names and descriptions (`api/src/menu-data.ts`).
- No real customers, testimonials, press or restaurant photography exist. Do not invent any.

## Product Principles

1. Show it working, don't describe it: the live connection between screens is the product's proof.
2. Each role gets the interface its situation needs: thumb-friendly for guests, glanceable for the kitchen, scannable for the owner.
3. Thai and English are equals, never an afterthought.
4. Honest demo: synthetic data and mock payments are always labelled.

## Accessibility & Inclusion

WCAG AA contrast, keyboard focus, reduced motion respected (the site already passes axe with 0 issues; keep it that way).
