# ТУГЧ (TUGCH) — Stage A.2: 2-minute offline owner demo

**What changed from Stage A**
- **Request flow.** The primary path is a free request: pick a shoe and size, then press **Үнэгүй хүсэлт илгээх** (send a free request). Before staff approve, the customer sees *“Хүсэлт хүлээн авлаа, үлдэгдлийг шалгаад баталгаажуулна”* (request received; we'll check stock and confirm). Staff then check sample stock for all three branches and either **approve** (which reserves the stock) or **send an alternative** size or branch, which the customer accepts or declines.
- **Photos.** The catalogue is 8 models: 6 use TUGCH's own supplied crops (local WebP, 1:1 ratio, alt text, lazy loading), and 2 keep a clearly labelled “Эх зураг дутуу” (original photo missing) placeholder. Names describe what each photo shows. **Codes, prices, sizes and stock are demo values** and are labelled as such.
- **Data handling.** No personal data: requests always use a locked fictional customer. Nothing is published, nothing is sent, no payment is taken.
- **Mobile and motion fixes.** The hero headline is no longer clipped, the phone-only presenter button has moved into the menus so it can't cover controls, and reduced motion now covers the reveals and the ticker.
- **Offline file.** `npm run build:single` produces one self-contained HTML file with fonts and photos inlined, and makes no network requests.
- **Docs.** See [docs/A2_REPORT.md](docs/A2_REPORT.md) for PASS / FAIL / not tested, [docs/MISSING_FILES.md](docs/MISSING_FILES.md) for what is still missing, and [docs/DEMO_GUIDE_A2.md](docs/DEMO_GUIDE_A2.md) for the 2-minute demo script.

```bash
npm ci
npm run dev                 # http://localhost:5173  (#admin for staff)
npm run build:single        # dist-single/index.html — offline, single file
npm run preview &           # serve dist/ at :4173
BASE_URL=http://localhost:4173 OFFLINE_FILE=dist-single/index.html npm run test:e2e
```

---

# ТУГЧ (TUGCH) — Stage A interactive client demonstration

A working e-commerce prototype for TUGCH, a three-branch footwear retailer in Ulaanbaatar. It has two parts:

- **Storefront (Mongolian)**: homepage, catalogue with working filters, product pages with colour and EU-size variants, cart, a checkout that confirms the order before payment, and order tracking.
- **Staff dashboard (`#admin`)**: orders, products, a size × branch inventory matrix, in-store sales, roles, notifications, reports and settings.

Both parts share one demo database. An order placed in the shop appears in the dashboard. Price changes, hidden products and stock changes show up in the shop immediately.

> **Demo only.** Products, prices and photos are samples. Orders are test data and stay in this browser's `localStorage`. No payments are taken, no messages are sent and no customer data is collected. See [docs/LIMITATIONS_AND_ROADMAP.md](docs/LIMITATIONS_AND_ROADMAP.md).

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173  (staff dashboard: http://localhost:5173/#admin)
npm run build        # static build in dist/ (relative paths, so any static host works)
npm run preview      # serve the build at http://localhost:4173
npm run build:single # dist-single/index.html — one self-contained file (offline preview, email)
```

Requirements: Node 18+ (tested on Node 22).

End-to-end verification (Playwright):

```bash
npx playwright install chromium   # once
npm run preview &                  # or npm run dev
BASE_URL=http://localhost:4173 npm run test:e2e
```

The suite drives the full demo through the UI. It writes `tests/report.json` and screenshots to `tests/screens/`. Stage A run: 51/51 (archived in `tests/stage-a/`). Stage A.2 run: see [docs/A2_REPORT.md](docs/A2_REPORT.md).

## Presenting

Open the **Демо** tab on the right edge of any page. It has the 11-step meeting script with live progress ticks, the demo staff switcher and **Анхны төлөв** (reset). Read [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) before the meeting.

## Photography

Stage A.2 bundles 14 of the 18 crops TUGCH supplied (9 catalogue photos, 5 category/store images) as local WebP. Two models are still placeholders. What is still needed is listed in [docs/MISSING_FILES.md](docs/MISSING_FILES.md), and every photo key is listed in [docs/PHOTO_SHOTLIST.md](docs/PHOTO_SHOTLIST.md). To add photos, run `node scripts/prepare-photos.mjs <folder> --credit "ТУГЧ"` and then `npm run build:single`. The script centre-crops to 1:1, writes 600/1200w WebP (or the native size when the source is smaller, never enlarged), generates alt text and inlines the photos in the offline file. Staff can also upload a photo per colour from the product editor.

## Project structure

```
src/
  App.tsx                 shell: storefront vs. dashboard, page transitions
  lib/                    hash router, formatting (₮, Asia/Ulaanbaatar time), motion presets, storage, clock
  data/
    types.ts              domain model (becomes the API contract)
    domain/               pure business rules: inventory, orders, catalogue, reports
    seed/                 sample catalogue + replayed history (orders, sales) for the demo
    store.ts              shared state + actions (each action = one future API endpoint)
    repository.ts         persistence boundary (localStorage today)
    permissions.ts        admin / moderator matrix (UI-level in Stage A)
    images.ts, photos.ts  image manifest (replaceable photography)
  components/             ui primitives, brand, storefront, admin, demo presenter
  pages/store/            Home, Shop, Product, Cart, Checkout, OrderStatus, Account, Info
  pages/admin/            Overview, Orders, Products, Inventory, Sales, Reports, Org (branches, staff, notifications, settings)
scripts/                  photo pipeline, shot-list generator
tests/e2e.mjs             Playwright verification of the whole demo
docs/                     demo guide, testing report, architecture, limitations & roadmap, shot list
```

## Design direction

- **Personality.** Established, trustworthy and modern. A premium retailer for many kinds of shoe, not an exclusive boutique.
- **Palette.** Warm ivory `#F7F5F0`, charcoal `#171717` and white, with warm neutrals in support. Signature gold `#B89957` is used sparingly as an accent and never as a surface. Status colours are muted and used only in the dashboard.
- **Type.** *Noto Serif Display* for editorial headlines and *Manrope* for interface and body text. Both were checked glyph by glyph for Mongolian Cyrillic (Ө ө Ү ү) and the ₮ sign, and both are bundled locally.
- **Layout.** An editorial 12-column grid. Every homepage section uses a different composition: asymmetric hero with an inset card, a numeral trust strip, staggered category tiles, a product rail, a spotlight split, a full-bleed banner, a sticky split, a dark sport band, a winter index with hover preview, a numbered order process, a branch ledger, a service triptych and a consultation band. Corners are square with hairline rules; there are no stacks of rounded cards, gradients or glassmorphism.
- **Motion** (Framer Motion, one easing curve `0.22, 1, 0.36, 1`):
  - masked headline lines and clip-path image reveals;
  - staggered product entrances and layout-animated filter results;
  - drawer, accordion and tab transitions, plus press feedback;
  - an auto-hiding header.
  Purchase actions are never delayed by animation, and `prefers-reduced-motion` is respected throughout via `MotionConfig reducedMotion="user"` and a CSS fallback.
- **Trust as product design.** Confirmation comes before payment, with no payment at submission. The design also includes:
  - order numbers, plus tracking that checks the phone number;
  - availability per branch on the product page and a same-day/next-day promise calculated in Ulaanbaatar time;
  - the verified branch address, phone, Facebook and Messenger always within reach.
  It makes no fabricated reviews, counts, awards, guarantees or refund terms.

## Research notes

- The Facebook page could not be fetched by automation, as the site blocks it. Business details come from the supplied screenshots and the verified interview notes.
- The local references (1000gutal.mn, avavstore.mn, market.mn) and international ones (on.com, aurelien-online.com) were read as page text, not inspected visually. Nike and Adidas were not fetched. Their influence comes from well-known design patterns, not from copying.
- Local conventions adopted:
  - `180,000₮` price formatting;
  - the "Хэмжээний хүснэгт" size-chart label;
  - delivery fee and timing stated near the top of the page.
- Gaps observed in local competitors that this build closes:
  - no visible online checkout path;
  - thin filtering;
  - no size-level stock;
  - untranslated English strings.
