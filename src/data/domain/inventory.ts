/**
 * Inventory rules. Pure functions over a mutable *draft* of the demo database.
 * The store clones the database, runs one of these, and commits the result atomically,
 * so a thrown DomainError leaves the real state untouched.
 *
 * Invariants (enforced here, mirrored later by the backend with DB constraints):
 *  - onHand >= 0, reserved >= 0, reserved <= onHand
 *  - stock can only be sold, transferred or reserved from what is *available* (onHand - reserved)
 *  - each order deducts stock at most once (see orders.ts `stockCommitted`)
 */
import type { Allocation, DemoDB, MovementType, Product, StockCell, VariantKey } from '../types';
import { uid } from '@/lib/format';
import { nowISO } from '@/lib/clock';

export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

export const vkey = (productId: string, colorId: string, size: number): VariantKey => `${productId}|${colorId}|${size}`;
export function parseKey(key: VariantKey) {
  const [productId, colorId, size] = key.split('|');
  return { productId, colorId, size: Number(size) };
}

const EMPTY: StockCell = { onHand: 0, reserved: 0 };
export const avail = (c: StockCell) => Math.max(0, c.onHand - c.reserved);

export function cell(db: DemoDB, key: VariantKey, branchId: string): StockCell {
  return db.inventory[key]?.[branchId] ?? EMPTY;
}

export function availableFor(db: DemoDB, key: VariantKey): number {
  const row = db.inventory[key];
  if (!row) return 0;
  return Object.values(row).reduce((s, c) => s + avail(c), 0);
}

export function totalsFor(db: DemoDB, key: VariantKey) {
  const row = db.inventory[key] ?? {};
  let onHand = 0, reserved = 0;
  for (const c of Object.values(row)) { onHand += c.onHand; reserved += c.reserved; }
  return { onHand, reserved, available: Math.max(0, onHand - reserved) };
}

/** size -> available units for one colour (all branches). */
export function availableBySize(db: DemoDB, product: Product, colorId: string): Record<number, number> {
  const out: Record<number, number> = {};
  for (const s of product.sizes) out[s] = availableFor(db, vkey(product.id, colorId, s));
  return out;
}

export interface ProductAvailability {
  total: number;
  sizesInStock: number[];
  /** Share of offered sizes that have at least one unit in any colour (0–1). */
  coverage: number;
  byColor: Record<string, number>;
}

export function productAvailability(db: DemoDB, product: Product): ProductAvailability {
  const sizeSet = new Set<number>();
  const byColor: Record<string, number> = {};
  let total = 0;
  for (const c of product.colors) {
    let ct = 0;
    for (const s of product.sizes) {
      const a = availableFor(db, vkey(product.id, c.id, s));
      if (a > 0) sizeSet.add(s);
      ct += a;
    }
    byColor[c.id] = ct;
    total += ct;
  }
  const sizesInStock = [...sizeSet].sort((a, b) => a - b);
  return { total, sizesInStock, coverage: product.sizes.length ? sizesInStock.length / product.sizes.length : 0, byColor };
}

function setCell(db: DemoDB, key: VariantKey, branchId: string, next: StockCell) {
  if (next.onHand < 0 || next.reserved < 0 || next.reserved > next.onHand) {
    throw new DomainError('Үлдэгдэл сөрөг эсвэл нөөцөлсөн тооноос бага болох боломжгүй.');
  }
  db.inventory[key] = { ...(db.inventory[key] ?? {}), [branchId]: next };
}

function log(db: DemoDB, type: MovementType, key: VariantKey, branchId: string, qty: number, by: string, note?: string, ref?: string) {
  db.movements.unshift({ id: uid('mv'), at: nowISO(), type, key, branchId, qty, by, note, ref });
  if (db.movements.length > 600) db.movements.length = 600;
}

function assertQty(qty: number) {
  if (!Number.isInteger(qty) || qty <= 0) throw new DomainError('Тоо ширхэг 1-ээс их бүхэл тоо байх ёстой.');
}

function branchName(db: DemoDB, id: string) {
  return db.branches.find((b) => b.id === id)?.name ?? id;
}

export function receiveStock(db: DemoDB, a: { key: VariantKey; branchId: string; qty: number; by: string; note?: string }) {
  assertQty(a.qty);
  const c = cell(db, a.key, a.branchId);
  setCell(db, a.key, a.branchId, { ...c, onHand: c.onHand + a.qty });
  log(db, 'receive', a.key, a.branchId, a.qty, a.by, a.note ?? 'Бараа хүлээн авсан');
}

/** Physical count correction. New on-hand may not drop below what is already promised to orders. */
export function adjustStock(db: DemoDB, a: { key: VariantKey; branchId: string; onHand: number; by: string; note?: string }) {
  if (!Number.isInteger(a.onHand) || a.onHand < 0) throw new DomainError('Үлдэгдэл 0 эсвэл түүнээс их бүхэл тоо байна.');
  const c = cell(db, a.key, a.branchId);
  if (a.onHand < c.reserved) throw new DomainError(`Энэ салбарт ${c.reserved} ширхэг захиалгад нөөцлөгдсөн тул ${c.reserved}-аас бага болгох боломжгүй.`);
  const delta = a.onHand - c.onHand;
  if (delta === 0) return;
  setCell(db, a.key, a.branchId, { ...c, onHand: a.onHand });
  log(db, 'adjust', a.key, a.branchId, delta, a.by, a.note ?? 'Тооллогоор засварласан');
}

export function transferStock(db: DemoDB, a: { key: VariantKey; from: string; to: string; qty: number; by: string }) {
  assertQty(a.qty);
  if (a.from === a.to) throw new DomainError('Өөр салбар сонгоно уу.');
  const src = cell(db, a.key, a.from);
  if (avail(src) < a.qty) throw new DomainError(`${branchName(db, a.from)}-д чөлөөт үлдэгдэл ${avail(src)} ширхэг байна.`);
  const dst = cell(db, a.key, a.to);
  setCell(db, a.key, a.from, { ...src, onHand: src.onHand - a.qty });
  setCell(db, a.key, a.to, { ...dst, onHand: dst.onHand + a.qty });
  log(db, 'transfer-out', a.key, a.from, -a.qty, a.by, `${branchName(db, a.to)} руу шилжүүлсэн`);
  log(db, 'transfer-in', a.key, a.to, a.qty, a.by, `${branchName(db, a.from)}-аас ирсэн`);
}

export function sellFromBranch(db: DemoDB, a: { key: VariantKey; branchId: string; qty: number; by: string; ref: string }) {
  assertQty(a.qty);
  const c = cell(db, a.key, a.branchId);
  if (avail(c) < a.qty) throw new DomainError(`${branchName(db, a.branchId)}-д чөлөөт үлдэгдэл ${avail(c)} ширхэг байна.`);
  setCell(db, a.key, a.branchId, { ...c, onHand: c.onHand - a.qty });
  log(db, 'sale', a.key, a.branchId, -a.qty, a.by, 'Дэлгүүрийн борлуулалт', a.ref);
}

export function reserve(db: DemoDB, al: Allocation, by: string, ref: string) {
  assertQty(al.qty);
  const c = cell(db, al.key, al.branchId);
  if (avail(c) < al.qty) throw new DomainError(`${branchName(db, al.branchId)}-д хүрэлцэх үлдэгдэл алга (чөлөөт: ${avail(c)}).`);
  setCell(db, al.key, al.branchId, { ...c, reserved: c.reserved + al.qty });
  log(db, 'reserve', al.key, al.branchId, al.qty, by, 'Захиалгад нөөцөлсөн', ref);
}

export function release(db: DemoDB, al: Allocation, by: string, ref: string) {
  const c = cell(db, al.key, al.branchId);
  const qty = Math.min(al.qty, c.reserved);
  if (qty <= 0) return;
  setCell(db, al.key, al.branchId, { ...c, reserved: c.reserved - qty });
  log(db, 'release', al.key, al.branchId, -qty, by, 'Нөөц чөлөөлсөн', ref);
}

/** Reserved units leave the shelf (handed to courier or customer). */
export function dispatch(db: DemoDB, al: Allocation, by: string, ref: string) {
  const c = cell(db, al.key, al.branchId);
  if (c.reserved < al.qty || c.onHand < al.qty) throw new DomainError('Нөөцлөгдсөн үлдэгдэл таарахгүй байна. Үлдэгдлээ шалгана уу.');
  setCell(db, al.key, al.branchId, { onHand: c.onHand - al.qty, reserved: c.reserved - al.qty });
  log(db, 'dispatch', al.key, al.branchId, -al.qty, by, 'Захиалгаар гарсан', ref);
}

/** Raise a low-stock notice once per variant until it is read. */
export function checkLowStock(db: DemoDB, key: VariantKey) {
  const left = availableFor(db, key);
  if (left > db.settings.lowStockThreshold) return;
  const { productId, colorId, size } = parseKey(key);
  const p = db.products.find((x) => x.id === productId);
  if (!p) return;
  const color = p.colors.find((c) => c.id === colorId)?.name ?? '';
  const link = `admin-product-${p.id}`;
  const dup = db.notifications.find((n) => !n.read && n.kind === 'stock' && n.link === link && n.body.includes(`${color} · Хэмжээ ${size} —`));
  if (dup) return;
  db.notifications.unshift({
    id: uid('nt'), at: nowISO(), kind: 'stock', read: false, link,
    title: left === 0 ? 'Үлдэгдэл дууслаа' : 'Үлдэгдэл цөөрлөө',
    body: `${p.name} · ${color} · Хэмжээ ${size} — нийт ${left} ширхэг үлдсэн.`,
  });
}
