/** Read-only aggregations for the dashboard and reports. Production: SQL views. */
import type { DemoDB } from '../types';
import { ubParts, sameUBDay } from '@/lib/format';
import { availableFor, productAvailability, vkey } from './inventory';

const DAY = 86400000;

export function dailySeries(db: DemoDB, days: number, now = new Date()) {
  const out: { label: string; date: Date; web: number; store: number; orders: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * DAY);
    const p = ubParts(d);
    const web = db.orders.filter((o) => o.status !== 'cancelled' && sameUBDay(o.createdAt, d));
    const store = db.sales.filter((s) => sameUBDay(s.at, d));
    out.push({ label: `${p.month}/${p.day}`, date: d, web: web.reduce((a, o) => a + o.subtotal, 0), store: store.reduce((a, s) => a + s.total, 0), orders: web.length });
  }
  return out;
}

export function periodKpis(db: DemoDB, days: number, now = new Date()) {
  const since = now.getTime() - days * DAY;
  const orders = db.orders.filter((o) => new Date(o.createdAt).getTime() >= since);
  const live = orders.filter((o) => o.status !== 'cancelled');
  const sales = db.sales.filter((s) => new Date(s.at).getTime() >= since);
  const web = live.reduce((a, o) => a + o.subtotal, 0);
  const store = sales.reduce((a, s) => a + s.total, 0);
  const units = live.reduce((a, o) => a + o.items.reduce((x, i) => x + i.qty, 0), 0) + sales.reduce((a, s) => a + s.lines.reduce((x, l) => x + l.qty, 0), 0);
  return {
    web, store, total: web + store, units,
    orders: orders.length,
    cancelled: orders.length - live.length,
    avgOrder: live.length ? Math.round(web / live.length) : 0,
    tickets: live.length + sales.length,
  };
}

export function topProducts(db: DemoDB, days: number, n = 5, now = new Date()) {
  const since = now.getTime() - days * DAY;
  const m = new Map<string, { name: string; units: number; revenue: number }>();
  const add = (id: string, name: string, q: number, v: number) => { const x = m.get(id) ?? { name, units: 0, revenue: 0 }; x.units += q; x.revenue += v; m.set(id, x); };
  db.orders.filter((o) => o.status !== 'cancelled' && new Date(o.createdAt).getTime() >= since).forEach((o) => o.items.forEach((i) => add(i.productId, i.name, i.qty, i.qty * i.unitPrice)));
  db.sales.filter((s) => new Date(s.at).getTime() >= since).forEach((s) => s.lines.forEach((l) => add(l.productId, l.name, l.qty, l.qty * l.unitPrice)));
  return [...m.entries()].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.units - a.units || b.revenue - a.revenue).slice(0, n);
}

export function sizeDemand(db: DemoDB, days: number, now = new Date()) {
  const since = now.getTime() - days * DAY;
  const m = new Map<number, number>();
  db.orders.filter((o) => o.status !== 'cancelled' && new Date(o.createdAt).getTime() >= since).forEach((o) => o.items.forEach((i) => m.set(i.size, (m.get(i.size) ?? 0) + i.qty)));
  db.sales.filter((s) => new Date(s.at).getTime() >= since).forEach((s) => s.lines.forEach((l) => m.set(l.size, (m.get(l.size) ?? 0) + l.qty)));
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([size, units]) => ({ size, units }));
}

export function byBranch(db: DemoDB, days: number, now = new Date()) {
  const since = now.getTime() - days * DAY;
  return db.branches.map((b) => {
    const sales = db.sales.filter((s) => s.branchId === b.id && new Date(s.at).getTime() >= since);
    let units = 0, value = 0;
    for (const p of db.products) for (const c of p.colors) for (const s of p.sizes) {
      const cell = db.inventory[vkey(p.id, c.id, s)]?.[b.id];
      if (cell) { units += cell.onHand; value += cell.onHand * p.price; }
    }
    return { branch: b, revenue: sales.reduce((a, s) => a + s.total, 0), tickets: sales.length, units, value };
  });
}

export function lowStock(db: DemoDB, limit = 8) {
  const rows: { productId: string; name: string; color: string; size: number; left: number }[] = [];
  for (const p of db.products.filter((x) => x.status === 'published')) for (const c of p.colors) for (const s of p.sizes) {
    const left = availableFor(db, vkey(p.id, c.id, s));
    if (left > 0 && left <= db.settings.lowStockThreshold) rows.push({ productId: p.id, name: p.name, color: c.name, size: s, left });
  }
  return { total: rows.length, rows: rows.sort((a, b) => a.left - b.left).slice(0, limit) };
}

export function thinCoverage(db: DemoDB) {
  return db.products
    .filter((p) => p.status === 'published')
    .map((p) => ({ p, a: productAvailability(db, p) }))
    .filter(({ a }) => a.coverage < db.settings.minSizeCoverage)
    .sort((x, y) => x.a.coverage - y.a.coverage);
}
