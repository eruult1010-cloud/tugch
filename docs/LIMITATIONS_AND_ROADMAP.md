# Limitations (Stage A) and production roadmap

## What Stage A is not

| Area | Stage A behaviour | Production |
|---|---|---|
| Data | Lives in one browser's `localStorage`. Tabs in the same browser sync; **other devices do not**. Clearing site data or **Анхны төлөв** resets it. | Server database, one source of truth for all staff and customers |
| Inventory | Correct rules, but **not a concurrent multi-user system**. Two staff on two devices see different data. | Transactions with row-level locking; audit log |
| Login | **Demo role switcher**, not authentication. Anyone can pick any account. | Per-staff accounts (password/OTP), sessions, server-side authorization |
| Payments | None. "Verify payment" is a manual button. Bank details are intentionally blank. | Manual bank-transfer verification first; QPay/card later if wanted |
| Notifications | In-dashboard list only. **No SMS, Messenger, email or push is sent.** | New-order alerts to staff phones; optional customer SMS with order number |
| Customers | No accounts. "My orders" and wishlist are per device. Tracking needs order number + last 4 phone digits. | Optional phone-number login (OTP); saved addresses |
| Catalogue | 23 **sample** products with placeholder art; names, prices and descriptions are illustrative | Real catalogue import (spreadsheet → database), real photography |
| Photos | None bundled (host access unavailable during build). Labelled placeholders; upload works per browser. | Client photography via `scripts/prepare-photos.mjs` or direct upload to object storage |
| Branches | Only Branch 1's address is verified (from Facebook). Branches 2–3 show "to be confirmed". | Owner supplies addresses, opening hours, map pins |
| Policies | Exchange is "available, conditions from staff". No return or refund terms are shown. | Owner-approved exchange and returns policy |
| Delivery | Fee, same-day cut-off and province note are configurable; the courier is not integrated | Courier hand-off (manifest/API if the contracted company offers one) |
| Reports | Computed from demo data and labelled as such; CSV copies to the clipboard (downloads are blocked in the preview frame) | Server reports, export to Excel |
| SEO / sharing | Client-rendered, hash routes | Next.js with server rendering, clean URLs, product structured data, Open Graph images |
| Hours | Not shown ("ask by phone"); the Facebook "always open" setting was not treated as verified | Owner-confirmed hours per branch |

Research limits: the Facebook page blocks automated access, so details come from the supplied screenshots. Reference sites were read as text only, not inspected visually.

## Inputs needed from TUGCH

1. Product list: name, code, category, price, colours, sizes, stock per branch (a spreadsheet is enough to start).
2. Original product photos (see `docs/PHOTO_SHOTLIST.md`) and the official logo file.
3. Addresses, hours and phone numbers for Branches 2 and 3.
4. Bank account details shown to customers after confirmation.
5. Exchange conditions (time limit, item condition), and whether returns or refunds are offered.
6. Province delivery practice (bus or courier, typical fee range).
7. Which staff take which roles, and who should receive new-order alerts.

## Roadmap

**Phase 1 — Foundation.** Next.js app with server rendering, a PostgreSQL database and an API that implements the store actions (see `ARCHITECTURE.md`). Staff authentication and role enforcement. Catalogue import from the owner's spreadsheet. Image storage and CDN. Hosting on a Mongolian or regional provider, with backups.

**Phase 2 — Operations.** Live multi-branch inventory with reservation transactions. New-order alerts to staff by SMS, Messenger or Telegram. A staff mobile workflow: confirm, reserve, call, mark shipped. In-store sale entry, optionally with a barcode or QR label per variant. A daily stock-count routine that replaces the notebook.

**Phase 3 — Customer trust and growth.** Customer order SMS with tracking link. Real store photos and a team or about page. Google Maps pins. Messenger chat plugin or deep links per product. Size advice. Back-in-stock requests for sold-out sizes.

**Phase 4 — Optional.** QPay or card payment after confirmation. Courier API. Loyalty. Marketing analytics (with consent). Facebook catalogue sync.

Each phase should end with the same kind of end-to-end test this repository ships (`tests/e2e.mjs`), extended for the server.
