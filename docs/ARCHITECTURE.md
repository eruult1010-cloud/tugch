# Architecture — and how a real backend replaces the demo layer

## Layers

```
UI (pages/, components/)          React 18 + TypeScript + Tailwind + Framer Motion
  │  reads via selectors, writes via actions only
Store (data/store.ts)             zustand: one action per business operation, permission check, toast
  │  clone → run domain function → commit (atomic; DomainError = no change)
Domain (data/domain/*.ts)         pure rules: inventory, orders, catalogue, reports — no React, no storage
  │
Repository (data/repository.ts)   Stage A: localStorage (+ cross-tab sync). Stage B: HTTP API.
```

The UI never touches storage or mutates data directly. Every write is a named action:

| Store action | Domain function | Future endpoint |
|---|---|---|
| `placeOrder` | `createOrder` | `POST /orders` |
| `confirm(orderId, allocations)` | `confirmOrder` → `reserve` | `POST /orders/:id/confirm` |
| `pay(orderId, how)` | `verifyPayment` | `POST /orders/:id/payment` |
| `ship` / `ready` / `complete` | `markShipped` / `markReady` / `completeOrder` → `dispatch` | `POST /orders/:id/{ship,ready,complete}` |
| `cancel(orderId, reason)` | `cancelOrder` → `release` | `POST /orders/:id/cancel` |
| `saveProduct`, `setPrice`, `setProductStatus` | — | `PUT /products/:id`, `PATCH …/price`, `PATCH …/status` |
| `receive`, `adjust`, `transfer` | `receiveStock`, `adjustStock`, `transferStock` | `POST /inventory/{receipts,counts,transfers}` |
| `recordSale` | `sellFromBranch` | `POST /sales` |
| `updateSettings`, `updateBranch` | — | `PUT /settings`, `PUT /branches/:id` |

To migrate, keep `types.ts` as the API contract. Move `domain/` to the server, where its invariants become transactions and constraints. Then replace each action body with a call through a typed API client, for example with TanStack Query for caching and refetching. The UI stays as it is.

## Inventory invariants

These are enforced in `domain/inventory.ts` and are needed server-side too:

- `onHand ≥ 0`, `reserved ≥ 0`, `reserved ≤ onHand`, per variant (`product|colour|size`) per branch.
- Selling, transferring and reserving draw only on **available** stock (`onHand − reserved`).
- Confirming an order reserves exactly the ordered quantity across the chosen branches. Cancelling releases the reservation.
- Stock leaves the shelf **once**. `dispatch` runs on ship, or on completion for pickup, and is guarded by `order.stockCommitted`.
- A stock count can't go below what is already reserved.
- Every change writes a `StockMovement` (who, when, where, reference), which is the "digital notebook".

In production these become a database transaction per operation, with row locks or a conditional update (`UPDATE … SET reserved = reserved + q WHERE onHand - reserved >= q`). The movement log is append-only.

## Order lifecycle (confirmation-first)

```
new ─confirm (reserve)→ confirmed ─ship (dispatch)→ shipped ─complete→ completed
                           └─ready (pickup)→ ready ─complete (dispatch)→ completed
new | confirmed | ready ─cancel (release)→ cancelled
payment: unpaid → verified (independent; required before completion)
```

The customer's tracking page derives its steps from the same order record, so it can never disagree with the dashboard.

## Time

All business time uses `Asia/Ulaanbaatar`, through `Intl.DateTimeFormat` in `lib/format.ts`, whatever the viewer's device zone. The same-day promise compares the Ulaanbaatar hour with `settings.delivery.cutoffHour`. The server should do the same and keep the promise on the order, as `fulfillment.promise` does here.

## Routing

`lib/router.tsx` is a small hash router. Views are plain `#names` (`#shop-women`, `#p-<slug>`, `#admin-order-<number>`), so the build works on any static host and in sandboxed previews, with refresh and back/forward working. Moving to Next.js maps each `Route` variant to a file route. Only that module changes.

## Seed data

`data/seed/index.ts` builds the sample catalogue and stock, then **replays history** through the real domain functions using an injectable clock (`lib/clock.ts`): opening receipt, two weeks of store sales, and eight web orders at different stages. Reports, reservations and the movement log therefore always agree. Bump `SCHEMA_VERSION` when the shape changes, and browsers reseed automatically.

## Permissions

`data/permissions.ts` holds a single matrix: admins can do everything; moderators can confirm orders, update fulfilment, receive stock, record sales and edit descriptions. Price, publish, payment verification, cancelling confirmed orders, stock counts, transfers, reports and settings need an admin. The UI hides or locks controls, and `commit` re-checks before any write. Production must enforce the same matrix on the server, with authenticated sessions.

## Images

`data/images.ts` resolves an image key to an asset. Photos are generated into `photos.ts` by `scripts/prepare-photos.mjs`. A `data:` URL (an admin upload) is also accepted, and anything missing gets a placeholder. In production, store CDN URLs on the product record, upload directly to object storage, and generate responsive sizes with `srcset`.
