/**
 * Confirmation-first order workflow (TUGCH's current business model):
 *
 *   new ──confirm(reserve stock)──▶ confirmed ──ship(dispatch)──▶ shipped ──▶ completed
 *                                      │                                    ▲
 *                                      └──ready(pickup, still reserved)─────┘ (dispatch on completion)
 *   new | confirmed | ready ──cancel(release)──▶ cancelled
 *
 * Payment is verified separately (bank transfer or cash); completion requires it.
 */
import type { Allocation, CartLine, DemoDB, FulfillmentMethod, Order, OrderItem, PaymentPreference, StoreSettings } from '../types';
import { DomainError, availableFor, avail, cell, checkLowStock, dispatch, release, reserve, vkey } from './inventory';
import { tug, ubParts, ubStamp, uid } from '@/lib/format';
import { clockNow, nowISO } from '@/lib/clock';

export interface DeliveryQuote {
  fee: number | null;
  promise: string;
  detail: string;
  sameDay: boolean;
}

export function deliveryQuote(s: StoreSettings, method: FulfillmentMethod, now: Date = clockNow()): DeliveryQuote {
  const { hour } = ubParts(now);
  const cutoff = `${String(s.delivery.cutoffHour).padStart(2, '0')}:00`;
  if (method === 'pickup') {
    return { fee: 0, sameDay: false, promise: 'Салбараас очиж авна', detail: 'Бараа бэлэн болмогц ажилтан тантай холбогдоно.' };
  }
  if (method === 'province') {
    return { fee: null, sameDay: false, promise: 'Орон нутгийн хүргэлт', detail: s.delivery.provinceNote };
  }
  const sameDay = s.delivery.sameDayEnabled && hour < s.delivery.cutoffHour;
  return sameDay
    ? { fee: s.delivery.ubFee, sameDay, promise: 'Өнөөдөр хүргэх боломжтой', detail: `${cutoff}-аас өмнөх захиалгыг баталгаажсан тохиолдолд өдөрт нь хүргэнэ.` }
    : { fee: s.delivery.ubFee, sameDay, promise: 'Маргааш хүргэгдэх төлөвтэй', detail: `${cutoff}-аас хойших захиалгыг ихэвчлэн дараагийн өдөр хүргэдэг.` };
}

export interface CheckoutInput {
  customer: { name: string; phone: string; note?: string };
  method: FulfillmentMethod;
  district?: string;
  address?: string;
  province?: string;
  branchId?: string;
  paymentPreference: PaymentPreference;
  lines: Pick<CartLine, 'productId' | 'colorId' | 'size' | 'qty'>[];
}

export function priceLines(db: DemoDB, lines: CheckoutInput['lines']): OrderItem[] {
  return lines.map((l) => {
    const p = db.products.find((x) => x.id === l.productId);
    if (!p || p.status !== 'published') throw new DomainError('Сагсанд байгаа нэг бараа одоогоор худалдаанд байхгүй байна.');
    const c = p.colors.find((x) => x.id === l.colorId);
    if (!c) throw new DomainError(`${p.name}: сонгосон өнгө олдсонгүй.`);
    return { productId: p.id, colorId: c.id, size: l.size, qty: l.qty, unitPrice: p.price, name: p.name, colorName: c.name, code: p.code, image: c.images[0] };
  });
}

function event(o: Order, label: string, by: string, note?: string) {
  o.history.push({ at: nowISO(), label, by, note });
}

export function createOrder(db: DemoDB, input: CheckoutInput, by = 'Вэбсайт'): Order {
  if (!input.lines.length) throw new DomainError('Сагс хоосон байна.');
  const items = priceLines(db, input.lines);
  for (const it of items) {
    const left = availableFor(db, vkey(it.productId, it.colorId, it.size));
    if (left < it.qty) throw new DomainError(`${it.name} (${it.colorName}, ${it.size}) — ${left > 0 ? `зөвхөн ${left} ширхэг үлдсэн` : 'дууссан байна'}.`);
  }
  const quote = deliveryQuote(db.settings, input.method, clockNow());
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  db.counters.order += 1;
  const number = `TG-${ubStamp(clockNow())}-${String(db.counters.order).padStart(3, '0')}`;
  const order: Order = {
    id: uid('ord'), number, createdAt: nowISO(), source: 'web',
    customer: { name: input.customer.name.trim(), phone: input.customer.phone.replace(/\D/g, ''), note: input.customer.note?.trim() || undefined },
    fulfillment: { method: input.method, district: input.district, address: input.address, province: input.province, branchId: input.branchId, promise: quote.promise },
    paymentPreference: input.paymentPreference,
    items, subtotal, deliveryFee: quote.fee, total: subtotal + (quote.fee ?? 0),
    status: 'new', paymentStatus: 'unpaid', allocations: [], stockCommitted: false, history: [], demo: true,
  };
  event(order, 'Захиалга хүлээн авсан', by);
  db.orders.unshift(order);
  db.notifications.unshift({
    id: uid('nt'), at: order.createdAt, kind: 'order', read: false, link: `admin-order-${number}`,
    title: 'Шинэ вэб захиалга', body: `${number} · ${order.customer.name} · ${tug(order.total)}${order.deliveryFee === null ? ' + хүргэлт' : ''}`,
  });
  return order;
}

export function findOrder(db: DemoDB, idOrNumber: string): Order {
  const o = db.orders.find((x) => x.id === idOrNumber || x.number === idOrNumber);
  if (!o) throw new DomainError('Захиалга олдсонгүй.');
  return o;
}

/**
 * Suggest where to take each item from. Preference order:
 *  1. the pickup branch, if it can fill the whole order
 *  2. any single branch that can fill the whole order (fewest courier pickups)
 *  3. per item, the branch with the most free stock (splitting if needed)
 */
export function suggestAllocations(db: DemoDB, order: Order): { allocations: Allocation[]; shortfall: string[] } {
  const keys = order.items.map((i) => ({ key: vkey(i.productId, i.colorId, i.size), qty: i.qty, label: `${i.name} · ${i.colorName} · ${i.size}` }));
  const branchIds = db.branches.map((b) => b.id);
  const ordered = order.fulfillment.branchId ? [order.fulfillment.branchId, ...branchIds.filter((b) => b !== order.fulfillment.branchId)] : branchIds;
  for (const b of ordered) {
    if (keys.every((k) => avail(cell(db, k.key, b)) >= k.qty)) return { allocations: keys.map((k) => ({ key: k.key, branchId: b, qty: k.qty })), shortfall: [] };
  }
  const allocations: Allocation[] = [];
  const shortfall: string[] = [];
  for (const k of keys) {
    let need = k.qty;
    const sorted = [...branchIds].sort((a, b) => avail(cell(db, k.key, b)) - avail(cell(db, k.key, a)));
    for (const b of sorted) {
      const can = Math.min(need, avail(cell(db, k.key, b)));
      if (can > 0) { allocations.push({ key: k.key, branchId: b, qty: can }); need -= can; }
      if (!need) break;
    }
    if (need > 0) shortfall.push(`${k.label} — ${need} ширхэг дутуу`);
  }
  return { allocations, shortfall };
}

export function confirmOrder(db: DemoDB, id: string, allocations: Allocation[], by: string) {
  const o = findOrder(db, id);
  if (o.status !== 'new') throw new DomainError('Энэ захиалга аль хэдийн баталгаажсан эсвэл хаагдсан байна.');
  // Every ordered unit must be covered exactly once.
  for (const it of o.items) {
    const k = vkey(it.productId, it.colorId, it.size);
    const covered = allocations.filter((a) => a.key === k).reduce((s, a) => s + a.qty, 0);
    if (covered !== it.qty) throw new DomainError(`${it.name} (${it.size}) — салбарын хуваарилалт ${it.qty} ширхэгтэй тэнцэх ёстой.`);
  }
  for (const al of allocations) reserve(db, al, by, o.number);
  o.allocations = allocations.map((a) => ({ ...a }));
  o.status = 'confirmed';
  event(o, 'Үлдэгдэл шалгаж баталгаажуулсан', by, 'Бараа салбарт нөөцлөгдсөн');
}

export function verifyPayment(db: DemoDB, id: string, by: string, how: string) {
  const o = findOrder(db, id);
  if (o.status === 'new') throw new DomainError('Эхлээд захиалгыг баталгаажуулна уу.');
  if (o.status === 'cancelled') throw new DomainError('Цуцлагдсан захиалга.');
  if (o.paymentStatus === 'verified') return;
  o.paymentStatus = 'verified';
  event(o, 'Төлбөр баталгаажсан', by, how);
  db.notifications.unshift({ id: uid('nt'), at: nowISO(), kind: 'payment', read: false, link: `admin-order-${o.number}`, title: 'Төлбөр баталгаажлаа', body: `${o.number} · ${tug(o.total)} · ${how}` });
}

function commitStock(db: DemoDB, o: Order, by: string) {
  if (o.stockCommitted) return; // never deduct twice
  for (const al of o.allocations) dispatch(db, al, by, o.number);
  o.stockCommitted = true;
  for (const al of o.allocations) checkLowStock(db, al.key);
}

export function markShipped(db: DemoDB, id: string, by: string) {
  const o = findOrder(db, id);
  if (o.fulfillment.method === 'pickup') throw new DomainError('Очиж авах захиалга хүргэлтэд гарахгүй.');
  if (o.status !== 'confirmed') throw new DomainError('Зөвхөн баталгаажсан захиалгыг хүргэлтэд гаргана.');
  commitStock(db, o, by);
  o.status = 'shipped';
  event(o, o.fulfillment.method === 'province' ? 'Орон нутаг руу илгээсэн' : 'Хүргэлтэд гарсан', by, 'Гэрээт хүргэлтийн компанид хүлээлгэн өгсөн');
}

export function markReady(db: DemoDB, id: string, by: string) {
  const o = findOrder(db, id);
  if (o.fulfillment.method !== 'pickup') throw new DomainError('Энэ захиалга хүргэлттэй.');
  if (o.status !== 'confirmed') throw new DomainError('Зөвхөн баталгаажсан захиалгыг бэлтгэнэ.');
  o.status = 'ready';
  event(o, 'Очиж авахад бэлэн', by);
}

export function completeOrder(db: DemoDB, id: string, by: string) {
  const o = findOrder(db, id);
  if (!['shipped', 'ready'].includes(o.status)) throw new DomainError('Хүргэлтэд гарсан эсвэл бэлэн болсон захиалгыг л дуусгана.');
  if (o.paymentStatus !== 'verified') throw new DomainError('Төлбөр баталгаажаагүй байна.');
  commitStock(db, o, by);
  o.status = 'completed';
  event(o, o.fulfillment.method === 'pickup' ? 'Хэрэглэгч хүлээн авсан' : 'Хүргэгдсэн', by);
}

export function cancelOrder(db: DemoDB, id: string, by: string, reason: string) {
  const o = findOrder(db, id);
  if (!['new', 'proposed', 'confirmed', 'ready'].includes(o.status)) throw new DomainError('Хүргэлтэд гарсан эсвэл дууссан захиалгыг цуцлах боломжгүй.');
  if (!o.stockCommitted) for (const al of o.allocations) release(db, al, by, o.number);
  o.allocations = [];
  o.status = 'cancelled';
  event(o, 'Захиалга цуцлагдсан', by, reason);
}

// ── Stage A.2: counter-offer when the requested size or branch can't be confirmed ──

/**
 * Staff offer another size and/or branch for one item. Nothing is reserved yet:
 * the customer has to agree first (by phone in real life; a button in the demo).
 */
export function proposeAlternative(db: DemoDB, id: string, p: { itemIndex: number; size: number; branchId: string; reason: string }, by: string) {
  const o = findOrder(db, id);
  if (o.status !== 'new') throw new DomainError('Зөвхөн шинэ хүсэлтэд санал илгээнэ.');
  const it = o.items[p.itemIndex];
  if (!it) throw new DomainError('Бараа олдсонгүй.');
  const product = db.products.find((x) => x.id === it.productId);
  if (!product?.sizes.includes(p.size)) throw new DomainError('Энэ хэмжээ энэ загварт байхгүй.');
  const free = avail(cell(db, vkey(it.productId, it.colorId, p.size), p.branchId));
  if (free < it.qty) throw new DomainError(`Санал болгох салбарт ${p.size} хэмжээ хүрэлцэхгүй (чөлөөт: ${free}).`);
  const samePickup = o.fulfillment.method !== 'pickup' || p.branchId === o.fulfillment.branchId;
  if (p.size === it.size && samePickup) throw new DomainError('Хүссэн хэмжээ, салбар хэвээр байна — шууд баталгаажуулна уу.');
  o.proposal = { itemIndex: p.itemIndex, fromSize: it.size, fromBranchId: o.fulfillment.branchId, size: p.size, branchId: p.branchId, reason: p.reason, at: nowISO(), by };
  o.status = 'proposed';
  const branch = db.branches.find((b) => b.id === p.branchId)?.name ?? p.branchId;
  event(o, 'Өөр хувилбар санал болгосон', by, `${p.reason} → хэмжээ ${p.size}, ${branch}`);
}

/** Customer agreed: swap the item to the offered size/branch, reserve, and confirm. */
export function acceptProposal(db: DemoDB, id: string, by: string) {
  const o = findOrder(db, id);
  if (o.status !== 'proposed' || !o.proposal) throw new DomainError('Хүлээгдэж буй санал алга.');
  const pr = o.proposal;
  const it = o.items[pr.itemIndex];
  it.size = pr.size;
  if (o.fulfillment.method === 'pickup') o.fulfillment.branchId = pr.branchId;
  const allocations: Allocation[] = [];
  o.items.forEach((x, i) => {
    const key = vkey(x.productId, x.colorId, x.size);
    if (i === pr.itemIndex) { allocations.push({ key, branchId: pr.branchId, qty: x.qty }); return; }
    const best = [...db.branches].sort((a, b) => avail(cell(db, key, b.id)) - avail(cell(db, key, a.id)))[0];
    allocations.push({ key, branchId: best.id, qty: x.qty });
  });
  for (const al of allocations) reserve(db, al, by, o.number);
  o.allocations = allocations;
  o.status = 'confirmed';
  o.proposal = undefined;
  event(o, 'Хэрэглэгч саналыг зөвшөөрсөн', by);
  event(o, 'Үлдэгдэл шалгаж баталгаажуулсан', by, 'Бараа салбарт нөөцлөгдсөн');
}

export function declineProposal(db: DemoDB, id: string, by: string) {
  const o = findOrder(db, id);
  if (o.status !== 'proposed') throw new DomainError('Хүлээгдэж буй санал алга.');
  o.proposal = undefined;
  o.status = 'cancelled';
  event(o, 'Захиалга цуцлагдсан', by, 'Хэрэглэгч саналаас татгалзсан');
}

export const STATUS_LABEL: Record<Order['status'], string> = {
  new: 'Шинэ',
  proposed: 'Санал илгээсэн',
  confirmed: 'Баталгаажсан',
  shipped: 'Хүргэлтэд гарсан',
  ready: 'Очиж авахад бэлэн',
  completed: 'Дууссан',
  cancelled: 'Цуцлагдсан',
};

export const METHOD_LABEL: Record<FulfillmentMethod, string> = {
  delivery: 'Улаанбаатар хүргэлт',
  pickup: 'Салбараас очиж авах',
  province: 'Орон нутаг',
};

export const PAYMENT_PREF_LABEL: Record<PaymentPreference, string> = {
  transfer: 'Дансаар шилжүүлэх',
  cash: 'Бэлнээр',
};
