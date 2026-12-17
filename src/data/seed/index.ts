/**
 * Builds the initial demo database. History (orders, store sales) is replayed through
 * the real domain functions with a back-dated clock, so stock, reservations, movements
 * and reports always agree with each other — exactly as they would after real use.
 */
import type { Branch, DemoDB, Inventory, StaffMember, StoreSettings } from '../types';
import { buildProducts } from './products';
import { vkey, sellFromBranch, receiveStock } from '../domain/inventory';
import { createOrder, confirmOrder, suggestAllocations, verifyPayment, markShipped, markReady, completeOrder, cancelOrder } from '../domain/orders';
import { withClock } from '@/lib/clock';
import { uid } from '@/lib/format';

export const SCHEMA_VERSION = 6;

export const DEFAULT_SETTINGS: StoreSettings = {
  announcement: {
    enabled: true,
    messages: [
      '17:00 хүртэл баталгаажвал өдөрт нь хүргэх боломжтой',
      'Төлбөрөө захиалга баталгаажсаны дараа төлнө',
      'Хэмжээ таарахгүй бол солиулах боломжтой',
      'Хотын хүргэлт 15,000₮ · Орон нутагт хүргэнэ',
    ],
  },
  delivery: {
    ubFee: 15000,
    cutoffHour: 17,
    sameDayEnabled: true,
    pickupEnabled: true,
    provinceEnabled: true,
    provinceNote: 'Орон нутгийн хүргэлтийн төлбөр, хугацааг ажилтан тантай холбогдож тодруулна.',
  },
  contact: {
    phone: '80405480',
    facebookUrl: 'https://www.facebook.com/tugchgutliindelguur1',
    messengerUrl: 'https://m.me/tugchgutliindelguur1',
  },
  payment: { bankName: '', accountName: '', accountNumber: '' },
  lowStockThreshold: 2,
  minSizeCoverage: 0.6,
};

export const DEFAULT_BRANCHES: Branch[] = [
  { id: 'b1', name: 'Салбар 1', shortName: '3, 4-р хороолол', address: '3, 4-р хороолол, Гандангийн хойд автобусны буудал, Улаанбаатар', verified: true, phone: '80405480', note: 'Facebook хуудсанд бүртгэлтэй хаяг' },
  { id: 'b2', name: 'Салбар 2', shortName: 'Хаяг тодруулж байна', address: '', verified: false, phone: '80405480', note: 'Хаягийг эзэмшигч баталгаажуулсны дараа оруулна' },
  { id: 'b3', name: 'Салбар 3', shortName: 'Хаяг тодруулж байна', address: '', verified: false, phone: '80405480', note: 'Хаягийг эзэмшигч баталгаажуулсны дараа оруулна' },
];

/** Demo staff accounts — illustrative names, not real employees. */
export const DEFAULT_STAFF: StaffMember[] = [
  { id: 'a1', name: 'Сарантуяа', role: 'admin', branchId: 'b1', initials: 'СТ' },
  { id: 'a2', name: 'Батболд', role: 'admin', branchId: 'b2', initials: 'ББ' },
  { id: 'a3', name: 'Оюунчимэг', role: 'admin', branchId: 'b3', initials: 'ОЧ' },
  { id: 'm1', name: 'Энхжин', role: 'moderator', branchId: 'b1', initials: 'ЭЖ' },
  { id: 'm2', name: 'Тэмүүлэн', role: 'moderator', branchId: 'b1', initials: 'ТМ' },
];

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sizes near the middle of a run sell most, so they are stocked deeper. */
function depth(size: number, sizes: number[]) {
  const mid = (sizes[0] + sizes[sizes.length - 1]) / 2;
  return Math.max(0.35, 1 - Math.abs(size - mid) / (sizes.length * 0.75));
}

const OVERRIDES: Record<string, Record<string, number>> = {
  // key -> branchId -> units. Demo story on the key model (Гялалзсан туузтай өсгийт туфль, Бордо):
  //   36 → in stock at Салбар 1 (approve directly)
  //   37 → none at Салбар 1, available at Салбар 2/3 (suggest another branch)
  //   38 → last unit · 39 → sold out everywhere (button disabled)
  [vkey('p02', 'burgundy', 35)]: { b1: 1, b2: 0, b3: 1 },
  [vkey('p02', 'burgundy', 36)]: { b1: 2, b2: 1, b3: 0 },
  [vkey('p02', 'burgundy', 37)]: { b1: 0, b2: 2, b3: 1 },
  [vkey('p02', 'burgundy', 38)]: { b1: 1, b2: 0, b3: 0 },
  [vkey('p02', 'burgundy', 39)]: { b1: 0, b2: 0, b3: 0 },
  [vkey('p02', 'burgundy', 40)]: { b1: 1, b2: 1, b3: 2 },
  [vkey('p02', 'black', 40)]: { b1: 0, b2: 0, b3: 0 },
  [vkey('m03', 'brown', 43)]: { b1: 2, b2: 1, b3: 1 },
};
/** Products deliberately stocked thinly so the admin can show size-coverage warnings. */
const THIN = new Set(['s03', 'k03']);

export function buildSeed(now = new Date()): DemoDB {
  const r = rng(20261211);
  const products = buildProducts(now);
  const inventory: Inventory = {};
  const branchWeight: Record<string, number> = { b1: 1, b2: 0.65, b3: 0.5 };
  for (const p of products) {
    for (const c of p.colors) {
      p.sizes.forEach((s, i) => {
        const key = vkey(p.id, c.id, s);
        const row: Record<string, { onHand: number; reserved: number }> = {};
        for (const b of DEFAULT_BRANCHES) {
          let q = Math.round((1.6 + r() * 5) * depth(s, p.sizes) * branchWeight[b.id]);
          if (THIN.has(p.id) && (i % 3 !== 1)) q = 0;
          if (r() < 0.12) q = 0;
          row[b.id] = { onHand: q, reserved: 0 };
        }
        const o = OVERRIDES[key];
        if (o) for (const [b, q] of Object.entries(o)) row[b] = { onHand: q, reserved: 0 };
        inventory[key] = row;
      });
    }
  }

  const db: DemoDB = {
    schema: SCHEMA_VERSION,
    seededAt: now.toISOString(),
    products,
    inventory,
    branches: DEFAULT_BRANCHES.map((b) => ({ ...b })),
    orders: [],
    sales: [],
    movements: [],
    notifications: [],
    settings: structuredClone(DEFAULT_SETTINGS),
    staff: DEFAULT_STAFF.map((s) => ({ ...s })),
    counters: { order: 40, sale: 120 },
  };

  const ago = (days: number, hours = 0, minutes = 0) => new Date(now.getTime() - days * 86400000 - hours * 3600000 - minutes * 60000);
  const at = <T,>(d: Date, fn: () => T) => withClock(d, fn);
  const ADMIN = 'Сарантуяа (админ)';
  const MOD = 'Энхжин (модератор)';

  // Opening stock receipt — the first page of the "digital notebook".
  at(ago(15, 2), () => {
    // The key demo model (p02) is left untouched so its stock story stays exact.
    for (const p of products.filter((x) => x.isNew && x.id !== 'p02').slice(0, 4)) {
      const c = p.colors[0];
      const s = p.sizes[Math.floor(p.sizes.length / 2)];
      receiveStock(db, { key: vkey(p.id, c.id, s), branchId: 'b1', qty: 2, by: ADMIN, note: 'Шинэ ачаа хүлээн авсан' });
    }
  });

  // Store sales over the last two weeks (powers reports and branch comparison).
  const sellable = products.filter((p) => p.status === 'published' && p.id !== 'p02');
  for (let d = 13; d >= 0; d--) {
    const count = 1 + Math.floor(r() * 3);
    for (let n = 0; n < count; n++) {
      const p = sellable[Math.floor(r() * sellable.length)];
      const c = p.colors[Math.floor(r() * p.colors.length)];
      const s = p.sizes[Math.floor(r() * p.sizes.length)];
      const b = DEFAULT_BRANCHES[r() < 0.55 ? 0 : r() < 0.6 ? 1 : 2].id;
      const key = vkey(p.id, c.id, s);
      const cellNow = db.inventory[key]?.[b];
      if (!cellNow || cellNow.onHand - cellNow.reserved < 1) continue;
      const when = ago(d, 2 + Math.floor(r() * 8), Math.floor(r() * 59));
      if (when > now) continue;
      at(when, () => {
        db.counters.sale += 1;
        const number = `ST-${db.counters.sale}`;
        sellFromBranch(db, { key, branchId: b, qty: 1, by: r() < 0.5 ? ADMIN : MOD, ref: number });
        db.sales.unshift({ id: uid('sale'), number, at: when.toISOString(), branchId: b, lines: [{ productId: p.id, colorId: c.id, size: s, qty: 1, unitPrice: p.price, name: p.name }], total: p.price, method: r() < 0.6 ? 'transfer' : 'cash', by: ADMIN });
      });
    }
  }

  type Script = { when: Date; lines: { productId: string; colorId: string; size: number; qty: number }[]; name: string; phone: string; method: 'delivery' | 'pickup' | 'province'; steps: string[]; district?: string; address?: string; province?: string; note?: string };
  const scripts: Script[] = [
    { when: ago(9, 5), name: 'Б. Номин', phone: '99000101', method: 'delivery', district: 'Сүхбаатар', address: '1-р хороо, 8-р байр (жишээ)', lines: [{ productId: 'p01', colorId: 'black', size: 37, qty: 1 }], steps: ['confirm', 'pay', 'ship', 'complete'] },
    { when: ago(6, 3), name: 'Э. Тэмүүжин', phone: '99000102', method: 'pickup', lines: [{ productId: 'p05', colorId: 'black', size: 42, qty: 1 }], steps: ['confirm', 'ready', 'pay-cash', 'complete'] },
    { when: ago(4, 6), name: 'Г. Сарнай', phone: '99000103', method: 'province', province: 'Дархан-Уул', address: 'Дархан хот (жишээ)', lines: [{ productId: 'p03', colorId: 'black', size: 38, qty: 1 }], steps: ['confirm', 'pay', 'ship', 'complete'] },
    { when: ago(2, 4), name: 'О. Мөнхбат', phone: '99000104', method: 'delivery', district: 'Баянзүрх', address: '26-р хороо (жишээ)', lines: [{ productId: 'p04', colorId: 'red', size: 41, qty: 1 }, { productId: 'k02', colorId: 'red', size: 30, qty: 1 }], steps: ['confirm', 'pay', 'ship'] },
    { when: ago(1, 2), name: 'Д. Хулан', phone: '99000105', method: 'delivery', district: 'Хан-Уул', address: '15-р хороо (жишээ)', lines: [{ productId: 'p01', colorId: 'black', size: 39, qty: 1 }], steps: ['confirm', 'cancel'] },
    { when: ago(0, 3), name: 'Ц. Ариунаа', phone: '99000106', method: 'delivery', district: 'Чингэлтэй', address: '4-р хороо (жишээ)', lines: [{ productId: 'p03', colorId: 'black', size: 37, qty: 1 }], steps: ['confirm'] },
    { when: ago(0, 0, 52), name: 'Н. Билгүүн', phone: '99000107', method: 'delivery', district: 'Баянгол', address: '3-р хороо (жишээ)', lines: [{ productId: 'p04', colorId: 'mint', size: 42, qty: 1 }], steps: [], note: 'Орой 18 цагаас хойш хүргээрэй' },
    { when: ago(0, 0, 14), name: 'С. Энхрий', phone: '99000108', method: 'pickup', lines: [{ productId: 'm03', colorId: 'brown', size: 43, qty: 1 }], steps: [] },
  ];

  for (const sc of scripts) {
    let number = '';
    at(sc.when, () => {
      const o = createOrder(db, {
        customer: { name: sc.name, phone: sc.phone, note: sc.note }, method: sc.method, district: sc.district, address: sc.address, province: sc.province,
        branchId: sc.method === 'pickup' ? 'b1' : undefined, paymentPreference: sc.method === 'pickup' ? 'cash' : 'transfer', lines: sc.lines,
      }, 'Вэбсайт');
      number = o.number;
    });
    sc.steps.forEach((step, i) => {
      const t = new Date(sc.when.getTime() + (i + 1) * 47 * 60000);
      at(t > now ? now : t, () => {
        const o = db.orders.find((x) => x.number === number)!;
        if (step === 'confirm') confirmOrder(db, number, suggestAllocations(db, o).allocations, MOD);
        if (step === 'pay') verifyPayment(db, number, ADMIN, 'Дансны шилжүүлэг шалгасан');
        if (step === 'pay-cash') verifyPayment(db, number, ADMIN, 'Бэлнээр хүлээн авсан');
        if (step === 'ship') markShipped(db, number, MOD);
        if (step === 'ready') markReady(db, number, MOD);
        if (step === 'complete') completeOrder(db, number, MOD);
        if (step === 'cancel') cancelOrder(db, number, ADMIN, 'Хэрэглэгч өөр хэмжээ сонгохоор шийдсэн');
      });
    });
  }

  // Only today's untouched web orders stay unread; history is already handled.
  const fresh = new Set(scripts.filter((s) => !s.steps.length).map((s) => s.when.getTime()));
  db.notifications.forEach((n) => { n.read = !(n.kind === 'order' && fresh.has(new Date(n.at).getTime())); });
  db.notifications.sort((a, b) => b.at.localeCompare(a.at));
  return db;
}
