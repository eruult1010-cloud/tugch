# Testing report — TUGCH Stage A

**Result: 51/51 automated checks passed.** The suite ran against the production build (`vite build` + `vite preview`), the single-file preview build (`npm run build:single`, also 51/51) and, earlier, the dev server, in Chromium (Google Chrome headless) through Playwright on 2026-12-11. Re-run it with `BASE_URL=… npm run test:e2e`.

## Method

`tests/e2e.mjs` drives the demo **through the UI**, the way a presenter would: clicking buttons, filling forms and choosing options. After each business step it reads the shared demo database from `localStorage` and checks the numbers: stock, reservations, totals and order status. It also sweeps every major page at **360, 390, 768, 1024, 1440 and 1920 px** for horizontal overflow, checks touch-target sizes on the mobile product page, loads the homepage with `prefers-reduced-motion: reduce`, and fails if any console error or uncaught exception occurs.

Screenshots from the run are in `tests/screens/`. During development the homepage, catalogue, product, cart drawer, checkout, success, tracking, stores, help, search, mobile menu and every dashboard screen were also captured at desktop and mobile widths and reviewed by eye.

## Automated checks

| # | Check | Result | Detail |
|---|---|---|---|
| 1 | Homepage renders hero headline | ✅ Pass |  |
| 2 | Announcement bar shows configured message | ✅ Pass |  |
| 3 | Women collection lists products | ✅ Pass | 11 бараа |
| 4 | Size filter (40) matches stock data | ✅ Pass | 10 shown / 10 expected |
| 5 | Colour filter narrows results | ✅ Pass | 6 |
| 6 | Clear filters restores list | ✅ Pass |  |
| 7 | Sort by price ascending | ✅ Pass | 119000, 139000, 149000, 159000, 159000 |
| 8 | Live search shows results | ✅ Pass |  |
| 9 | Search submits to catalogue with query chip | ✅ Pass |  |
| 10 | Empty results state | ✅ Pass |  |
| 11 | Sold-out size disabled (black 40) | ✅ Pass |  |
| 12 | Add without size asks for size | ✅ Pass |  |
| 13 | Branch availability shown for variant | ✅ Pass |  |
| 14 | Cart drawer opens after add | ✅ Pass |  |
| 15 | Cart quantity edit + subtotal | ✅ Pass | Нийт (хотын хүргэлттэй)293,000₮ |
| 16 | Cart survives refresh | ✅ Pass |  |
| 17 | Checkout validates phone | ✅ Pass |  |
| 18 | Demo notice before submit | ✅ Pass |  |
| 19 | Success message 1 | ✅ Pass |  |
| 20 | Success message 2 | ✅ Pass |  |
| 21 | Success message 3 | ✅ Pass |  |
| 22 | Persistent order number created | ✅ Pass | TG-261211-049 |
| 23 | Order stored with correct total | ✅ Pass | 293000 |
| 24 | Cart cleared after order | ✅ Pass |  |
| 25 | New order listed in admin | ✅ Pass |  |
| 26 | Notification created | ✅ Pass |  |
| 27 | Confirm reserves stock (reserved +2, on-hand unchanged) | ✅ Pass | {"k0":{"onHand":10,"reserved":0},"k1":{"onHand":10,"reserved":2}} |
| 28 | Customer tracking reflects confirmation | ✅ Pass |  |
| 29 | Ship deducts stock once (on-hand −2, reserved −2) | ✅ Pass | {"onHand":8,"reserved":0} |
| 30 | Complete does not deduct again | ✅ Pass | {"onHand":8,"reserved":0} |
| 31 | Price change visible on storefront | ✅ Pass |  |
| 32 | Hidden product unavailable on storefront | ✅ Pass |  |
| 33 | Hidden product removed from catalogue | ✅ Pass |  |
| 34 | Product created with uploaded image + stock | ✅ Pass | p_mxis5qhodppm9 |
| 35 | New product appears in storefront immediately | ✅ Pass |  |
| 36 | Receive stock (+3) | ✅ Pass |  |
| 37 | Transfer moves 2 units between branches | ✅ Pass |  |
| 38 | Cannot count below reserved (no negative/over-promise) | ✅ Pass |  |
| 39 | Movement ledger records operations | ✅ Pass | 48 entries |
| 40 | Store sale deducts branch stock | ✅ Pass |  |
| 41 | Cancel releases reservation | ✅ Pass |  |
| 42 | Moderator cannot edit price/publish | ✅ Pass |  |
| 43 | Moderator settings locked | ✅ Pass |  |
| 44 | Moderator cannot open reports | ✅ Pass |  |
| 45 | Delivery fee setting reflected on storefront | ✅ Pass |  |
| 46 | Back button returns to previous view | ✅ Pass |  |
| 47 | Demo reset restores seed | ✅ Pass |  |
| 48 | No horizontal overflow at 360–1920px (18 views each) | ✅ Pass |  |
| 49 | Mobile PDP touch targets ≥ 32px | ✅ Pass |  |
| 50 | Reduced-motion: hero visible immediately | ✅ Pass |  |
| 51 | No console errors during run | ✅ Pass |  |

## Issues found and fixed

| # | Found by | Problem | Fix |
|---|---|---|---|
| 1 | E2E | Order, stock and payment actions that return nothing were treated as failures. No success toast appeared, and the payment dialog stayed open even though the change had been saved. | Each transaction now reports success explicitly. |
| 2 | E2E | A search started from the header was lost when the catalogue mounted, because React StrictMode runs effects twice. | The hand-off now expires by time instead of being consumed. |
| 3 | E2E | Uploading a photo in the product editor was ignored unless the upload button had been clicked first. | Uploads default to the active colour. |
| 4 | E2E | Colour swatches on product cards were 14 px touch targets, and the size-chart link was about 20 px. | Swatch hit areas are now 32 px and the link is 44 px; the visual size is unchanged. |
| 5 | Visual | Images revealed on scroll never appeared: the observer watched the clipped element itself. | The observer now watches an unclipped wrapper. |
| 6 | Visual | The filter sidebar was pushed about 150 px down, because a sticky element sat inside an `overflow:hidden` parent. | The panel now slides in instead of animating its width. |
| 7 | Visual | The homepage category grid broke into misaligned rows. | Redesigned as five tiles on a staggered baseline; swipeable on mobile. |
| 8 | Visual | Hairline grid backgrounds bled into the page gutters (service and stores sections). | The grid is wrapped inside the page container. |
| 9 | Visual | The presenter tab covered dashboard navigation, and its centring transform clashed with the motion transform. | Moved to the right edge with plain positioning. |
| 10 | Visual | Scroll-snapped tab rows lost their left padding on mobile. | Tab and chip rows no longer snap; card rails got scroll padding. |
| 11 | Visual | The editor preview showed new products as "Дууссан" (sold out). | Preview mode ignores live stock. |
| 12 | Visual | The demo ribbon wrapped to three lines on phones, and announcements were cut off at 360 px. | Mobile copy shortened; announcements rewritten to fit. |
| 13 | Copy review | Two unverified claims had crept in ("most asked this week", "closest branch"). | Both removed; copy limited to verified facts. |
| 14 | Visual | Placeholder captions crowded small thumbnails. | Captions hide in small containers (container query). |

## Creative and design audit

| Area | Assessment | Action taken |
|---|---|---|
| Typography | The editorial serif plus geometric sans gives clear hierarchy. Mongolian glyphs (Ө ө Ү ү) and ₮ were verified in both fonts. | Display sizes tightened; the serif is used only at 24 px and above. |
| Visual hierarchy | Each page has one clear primary action; prices and sizes are always visible. | The sticky mobile purchase bar appears only when the main button scrolls away. |
| Spacing | Consistent 4-px scale and 80–112 px section rhythm. | Gutter bleed fixed (issue 8). |
| Image composition | Fixed 4:5 product ratio and 3:4 tiles; editorial slots crop well at every width. | **Open:** real photography is still needed, and is the largest remaining quality gap. |
| Brand consistency | Gold appears as an accent only (italic word, numerals, active markers); ivory and charcoal carry the surfaces. | The monogram mark is an interpretation of the logo until the official file arrives. |
| Originality | No template patterns: every homepage section uses a different composition, and nothing sits in rounded cards. | Categories redesigned (issue 7). |
| Motion | One easing curve, short durations on interactions, longer reveals for editorial moments. Respects reduced motion. Purchase actions are never blocked. | Scroll-reveal bug fixed (issue 5). |
| Customer trust | Confirmation-first flow, order numbers, phone-checked tracking, per-branch stock, Ulaanbaatar-time delivery promise, verified address, and every unknown labelled. | Unverified claims removed (issue 13). |
| Shopping usability | Real filters, live search, empty states, disabled sold-out variants, quantity limited by stock, validation in Mongolian. | Touch targets enlarged (issue 4). |
| Admin usability | Queue-first overview, one obvious next step per order status, bottom tabs on mobile, inline price and stock editing. | — |

## Not tested and known gaps

- **No real phones or Safari/Firefox.** Only Chromium was used; responsive behaviour was checked by viewport emulation.
- **No full screen-reader pass.** Semantics, labels, focus return and keyboard use (Escape, arrows, Enter) were built in, but not checked with VoiceOver or NVDA.
- **Placeholder imagery only**, so photo-specific checks (cropping of real shoes, loading performance with real images) are still to do.
- Lighthouse and other performance audits were not run. The storefront bundle is about 148 KB gzipped, and the dashboard is a separate 31 KB chunk.
- Animation smoothness was judged from captures and code review; no frame-rate profiling was done on low-end devices.
