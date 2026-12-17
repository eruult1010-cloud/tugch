/**
 * Shared application state for storefront + admin.
 *
 * Every mutation goes through `commit`, which clones the database, runs a domain
 * function, and only then swaps state in. A DomainError leaves state untouched and
 * becomes a friendly toast. Each action is one future API endpoint.
 */
import { create } from 'zustand';
import { useMemo } from 'react';
import type { Allocation, CartLine, ClientState, DemoDB, Order, Product, ProductStatus, StaffMember, StoreSale, StoreSettings, Branch, VariantKey } from './types';
import { buildSeed, SCHEMA_VERSION } from './seed';
import { dbRepository, clientRepository } from './repository';
import { DomainError, availableFor, adjustStock, receiveStock, transferStock, sellFromBranch, vkey, checkLowStock } from './domain/inventory';
import { createOrder, confirmOrder, verifyPayment, markShipped, markReady, completeOrder, cancelOrder, proposeAlternative, acceptProposal, declineProposal, type CheckoutInput } from './domain/orders';
import { can, type Permission } from './permissions';
import { tug, uid } from '@/lib/format';
import { nowISO } from '@/lib/clock';

export type ToastKind = 'success' | 'error' | 'info';
export interface Toast { id: string; kind: ToastKind; title: string; body?: string; link?: { label: string; hash: string } }

const DEFAULT_CLIENT: ClientState = { cart: [], wishlist: [], myOrders: [], activeStaffId: 'a1', demoBannerDismissed: false };

function loadDB(): DemoDB {
  const saved = dbRepository.load();
  if (saved && saved.schema === SCHEMA_VERSION) return saved;
  const fresh = buildSeed();
  dbRepository.save(fresh);
  return fresh;
}
function loadClient(): ClientState {
  return { ...DEFAULT_CLIENT, ...(clientRepository.load() ?? {}) };
}

interface State {
  db: DemoDB;
  client: ClientState;
  toasts: Toast[];
  cartOpen: boolean;
  lastAdded: { productId: string; colorId: string; size: number; at: number } | null;

  toast(t: Omit<Toast, 'id'>): void;
  dismissToast(id: string): void;
  setCartOpen(open: boolean): void;

  addToCart(l: { productId: string; colorId: string; size: number; qty: number }): boolean;
  setLineQty(id: string, qty: number): void;
  removeLine(id: string): void;
  clearCart(): void;
  toggleWishlist(productId: string): void;
  placeOrder(input: Omit<CheckoutInput, 'lines'>, lines?: CheckoutInput['lines']): Order | null;

  setActiveStaff(id: string): void;
  dismissDemoBanner(): void;

  saveProduct(p: Product, stock?: { key: VariantKey; branchId: string; qty: number }[]): boolean;
  setProductStatus(id: string, status: ProductStatus): void;
  setPrice(id: string, price: number): void;

  receive(key: VariantKey, branchId: string, qty: number, note?: string): boolean;
  adjust(key: VariantKey, branchId: string, onHand: number, note?: string): boolean;
  transfer(key: VariantKey, from: string, to: string, qty: number): boolean;
  recordSale(branchId: string, lines: { key: VariantKey; qty: number }[], method: StoreSale['method']): StoreSale | null;

  confirm(orderId: string, allocations: Allocation[]): boolean;
  pay(orderId: string, how: string): boolean;
  ship(orderId: string): boolean;
  ready(orderId: string): boolean;
  complete(orderId: string): boolean;
  cancel(orderId: string, reason: string): boolean;
  propose(orderId: string, p: { itemIndex: number; size: number; branchId: string; reason: string }): boolean;
  /** Customer's answer to a proposal. `asStaff` = staff recording a phone reply. */
  answerProposal(orderId: string, accept: boolean, asStaff?: boolean): boolean;

  updateSettings(patch: (s: StoreSettings) => void): boolean;
  updateBranch(b: Branch): boolean;
  markRead(id: string): void;
  markAllRead(): void;
  resetDemo(): void;
}

export const useStore = create<State>()((set, get) => {
  const staff = (): StaffMember | undefined => get().db.staff.find((s) => s.id === get().client.activeStaffId);
  const actor = () => { const s = staff(); return s ? `${s.name} (${s.role === 'admin' ? 'админ' : 'модератор'})` : 'Ажилтан'; };

  function fail(e: unknown) {
    const msg = e instanceof DomainError ? e.message : 'Алдаа гарлаа. Дахин оролдоно уу.';
    if (!(e instanceof DomainError)) console.error(e);
    get().toast({ kind: 'error', title: 'Гүйцэтгэх боломжгүй', body: msg });
  }

  /** Transaction: clone → mutate → persist. Returns the fn result or undefined on failure. */
  function commit<T>(fn: (draft: DemoDB) => T, perm?: Permission): T | undefined {
    if (perm && !can(staff(), perm)) {
      get().toast({ kind: 'error', title: 'Эрх хүрэхгүй байна', body: 'Энэ үйлдлийг зөвхөн админ эрхтэй ажилтан хийнэ.' });
      return undefined;
    }
    const draft = structuredClone(get().db);
    try {
      const out = fn(draft);
      set({ db: draft });
      dbRepository.save(draft);
      return out;
    } catch (e) {
      fail(e);
      return undefined;
    }
  }

  function setClient(patch: Partial<ClientState> | ((c: ClientState) => Partial<ClientState>)) {
    const next = { ...get().client, ...(typeof patch === 'function' ? patch(get().client) : patch) };
    set({ client: next });
    clientRepository.save(next);
  }

  const ok = (title: string, body?: string, link?: Toast['link']) => get().toast({ kind: 'success', title, body, link });

  return {
    db: loadDB(),
    client: loadClient(),
    toasts: [],
    cartOpen: false,
    lastAdded: null,

    toast(t) {
      const id = uid('t');
      set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id }] }));
      setTimeout(() => get().dismissToast(id), t.kind === 'error' ? 6000 : 4200);
    },
    dismissToast(id) { set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })); },
    setCartOpen(open) { set({ cartOpen: open }); },

    addToCart(l) {
      const { db, client } = get();
      const p = db.products.find((x) => x.id === l.productId);
      if (!p || p.status !== 'published') { fail(new DomainError('Энэ бараа одоогоор худалдаанд байхгүй.')); return false; }
      const left = availableFor(db, vkey(l.productId, l.colorId, l.size));
      const existing = client.cart.find((c) => c.productId === l.productId && c.colorId === l.colorId && c.size === l.size);
      const want = (existing?.qty ?? 0) + l.qty;
      if (left <= 0) { fail(new DomainError('Энэ хэмжээ дууссан байна.')); return false; }
      if (want > left) { fail(new DomainError(`Энэ хэмжээ ${left} ширхэг л үлдсэн байна.`)); return false; }
      setClient((c) => ({
        cart: existing
          ? c.cart.map((x) => (x.id === existing.id ? { ...x, qty: want } : x))
          : [...c.cart, { id: uid('cl'), productId: l.productId, colorId: l.colorId, size: l.size, qty: l.qty, addedAt: nowISO() } as CartLine],
      }));
      set({ lastAdded: { ...l, at: Date.now() } });
      return true;
    },
    setLineQty(id, qty) {
      const line = get().client.cart.find((c) => c.id === id);
      if (!line) return;
      const left = availableFor(get().db, vkey(line.productId, line.colorId, line.size));
      const q = Math.max(1, Math.min(qty, Math.max(1, left)));
      if (qty > left) get().toast({ kind: 'info', title: `Энэ хэмжээ ${left} ширхэг үлдсэн`, body: 'Тоо ширхэгийг үлдэгдэлд тааруулав.' });
      setClient((c) => ({ cart: c.cart.map((x) => (x.id === id ? { ...x, qty: q } : x)) }));
    },
    removeLine(id) { setClient((c) => ({ cart: c.cart.filter((x) => x.id !== id) })); },
    clearCart() { setClient({ cart: [] }); },
    toggleWishlist(productId) {
      const has = get().client.wishlist.includes(productId);
      setClient((c) => ({ wishlist: has ? c.wishlist.filter((x) => x !== productId) : [...c.wishlist, productId] }));
      get().toast({ kind: 'info', title: has ? 'Хүслийн жагсаалтаас хасав' : 'Хүслийн жагсаалтад нэмэв', link: has ? undefined : { label: 'Харах', hash: 'wishlist' } });
    },
    placeOrder(input, lines) {
      const fromCart = !lines;
      const ls = lines ?? get().client.cart.map(({ productId, colorId, size, qty }) => ({ productId, colorId, size, qty }));
      const order = commit((d) => createOrder(d, { ...input, lines: ls }));
      if (!order) return null;
      setClient((c) => ({ myOrders: [order.number, ...c.myOrders].slice(0, 20), cart: fromCart ? [] : c.cart }));
      return order;
    },

    setActiveStaff(id) { setClient({ activeStaffId: id }); const s = get().db.staff.find((x) => x.id === id); if (s) get().toast({ kind: 'info', title: `${s.name} нэвтэрлээ`, body: s.role === 'admin' ? 'Админ эрх — бүх үйлдэл нээлттэй.' : 'Модератор эрх — үнэ, төлбөр, тохиргоо хаалттай.' }); },
    dismissDemoBanner() { setClient({ demoBannerDismissed: true }); },

    saveProduct(p, stock) {
      const isNew = !get().db.products.some((x) => x.id === p.id);
      const prev = get().db.products.find((x) => x.id === p.id);
      if (isNew && !can(staff(), 'products.create')) return !!commit(() => true, 'products.create');
      if (prev && prev.price !== p.price && !can(staff(), 'products.price')) return !!commit(() => true, 'products.price');
      if (prev && prev.status !== p.status && !can(staff(), 'products.publish')) return !!commit(() => true, 'products.publish');
      const res = commit((d) => {
        if (!p.name.trim()) throw new DomainError('Барааны нэр оруулна уу.');
        if (!(p.price > 0)) throw new DomainError('Үнэ 0-ээс их байх ёстой.');
        if (!p.colors.length) throw new DomainError('Дор хаяж нэг өнгө нэмнэ үү.');
        if (!p.sizes.length) throw new DomainError('Дор хаяж нэг хэмжээ сонгоно уу.');
        if (d.products.some((x) => x.slug === p.slug && x.id !== p.id)) p = { ...p, slug: `${p.slug}-${p.id.slice(-4)}` };
        const next = { ...p, updatedAt: nowISO() };
        const i = d.products.findIndex((x) => x.id === p.id);
        if (i >= 0) d.products[i] = next; else d.products.unshift(next);
        for (const c of next.colors) for (const s of next.sizes) {
          const k = vkey(next.id, c.id, s);
          if (!d.inventory[k]) d.inventory[k] = Object.fromEntries(d.branches.map((b) => [b.id, { onHand: 0, reserved: 0 }]));
        }
        for (const st of stock ?? []) if (st.qty > 0) receiveStock(d, { key: st.key, branchId: st.branchId, qty: st.qty, by: actor(), note: 'Шинэ бараа бүртгэхэд' });
        d.notifications.unshift({ id: uid('nt'), at: nowISO(), kind: 'product', read: true, link: `admin-product-${next.id}`, title: isNew ? 'Шинэ бараа нэмэгдлээ' : 'Бараа шинэчлэгдлээ', body: `${next.name} · ${tug(next.price)} · ${next.status === 'published' ? 'Нийтлэгдсэн' : 'Нуусан'}` });
        return next;
      }, isNew ? 'products.create' : 'products.edit');
      if (res) ok(isNew ? 'Бараа нэмэгдлээ' : 'Өөрчлөлт хадгалагдлаа', res.status === 'published' ? 'Дэлгүүрт шууд харагдана.' : 'Нуусан төлөвтэй — дэлгүүрт харагдахгүй.', res.status === 'published' ? { label: 'Дэлгүүрт харах', hash: `p-${res.slug}` } : undefined);
      return !!res;
    },
    setProductStatus(id, status) {
      const r = commit((d) => { const p = d.products.find((x) => x.id === id)!; p.status = status; p.updatedAt = nowISO(); return p; }, 'products.publish');
      if (r) ok(status === 'published' ? 'Нийтлэгдлээ' : 'Нуугдлаа', status === 'published' ? `${r.name} дэлгүүрт харагдаж байна.` : `${r.name} дэлгүүрээс нуугдсан.`);
    },
    setPrice(id, price) {
      const r = commit((d) => {
        if (!Number.isFinite(price) || price <= 0) throw new DomainError('Үнэ буруу байна.');
        const p = d.products.find((x) => x.id === id)!;
        p.price = Math.round(price); p.updatedAt = nowISO(); return p;
      }, 'products.price');
      if (r) ok('Үнэ шинэчлэгдлээ', `${r.name} — ${tug(r.price)}. Дэлгүүр, сагсанд шууд тусна.`);
    },

    receive(key, branchId, qty, note) { const r = commit((d) => { receiveStock(d, { key, branchId, qty, note, by: actor() }); return true; }, 'inventory.receive'); if (r !== undefined) ok('Бараа хүлээн авлаа', `+${qty} ширхэг`); return r !== undefined; },
    adjust(key, branchId, onHand, note) { const r = commit((d) => { adjustStock(d, { key, branchId, onHand, note, by: actor() }); checkLowStock(d, key); return true; }, 'inventory.adjust'); return r !== undefined; },
    transfer(key, from, to, qty) { const r = commit((d) => { transferStock(d, { key, from, to, qty, by: actor() }); return true; }, 'inventory.transfer'); if (r !== undefined) ok('Шилжүүлэг бүртгэгдлээ', `${qty} ширхэг`); return r !== undefined; },
    recordSale(branchId, lines, method) {
      const sale = commit((d) => {
        if (!lines.length) throw new DomainError('Борлуулах бараа сонгоно уу.');
        d.counters.sale += 1;
        const number = `ST-${d.counters.sale}`;
        const saleLines = lines.map((l) => {
          const [productId, colorId, size] = l.key.split('|');
          const p = d.products.find((x) => x.id === productId)!;
          sellFromBranch(d, { key: l.key, branchId, qty: l.qty, by: actor(), ref: number });
          checkLowStock(d, l.key);
          return { productId, colorId, size: Number(size), qty: l.qty, unitPrice: p.price, name: p.name };
        });
        const s: StoreSale = { id: uid('sale'), number, at: nowISO(), branchId, lines: saleLines, total: saleLines.reduce((a, l) => a + l.qty * l.unitPrice, 0), method, by: actor() };
        d.sales.unshift(s);
        return s;
      }, 'sales.record');
      if (sale) ok('Борлуулалт бүртгэгдлээ', `${sale.number} · ${tug(sale.total)} · үлдэгдлээс хасагдлаа`);
      return sale ?? null;
    },

    confirm(id, allocations) { const r = commit((d) => { confirmOrder(d, id, allocations, actor()); return true; }, 'orders.confirm'); if (r !== undefined) ok('Захиалга баталгаажлаа', 'Бараа салбарт нөөцлөгдлөө. Хэрэглэгчид төлбөрийн мэдээлэл өгнө үү.'); return r !== undefined; },
    pay(id, how) { const r = commit((d) => { verifyPayment(d, id, actor(), how); return true; }, 'payments.verify'); if (r !== undefined) ok('Төлбөр баталгаажлаа'); return r !== undefined; },
    ship(id) { const r = commit((d) => { markShipped(d, id, actor()); return true; }, 'orders.fulfil'); if (r !== undefined) ok('Хүргэлтэд гарлаа', 'Үлдэгдлээс хасагдлаа.'); return r !== undefined; },
    ready(id) { const r = commit((d) => { markReady(d, id, actor()); return true; }, 'orders.fulfil'); if (r !== undefined) ok('Очиж авахад бэлэн'); return r !== undefined; },
    complete(id) { const r = commit((d) => { completeOrder(d, id, actor()); return true; }, 'orders.fulfil'); if (r !== undefined) ok('Захиалга дууслаа'); return r !== undefined; },
    cancel(id, reason) {
      const o = get().db.orders.find((x) => x.id === id || x.number === id);
      const perm: Permission = o?.status === 'new' ? 'orders.confirm' : 'orders.cancel';
      const r = commit((d) => { cancelOrder(d, id, actor(), reason); return true; }, perm);
      if (r !== undefined) ok('Захиалга цуцлагдлаа', 'Нөөцөлсөн бараа үлдэгдэлд буцлаа.');
      return r !== undefined;
    },

    propose(id, p) { const r = commit((d) => { proposeAlternative(d, id, p, actor()); return true; }, 'orders.confirm'); if (r) ok('Санал илгээгдлээ', 'Хэрэглэгчийн хариуг хүлээж байна. Демо: хэрэглэгчийн хуудаснаас хариулж болно.'); return !!r; },
    answerProposal(id, accept, asStaff) {
      const by = asStaff ? `${actor()} — утсаар` : 'Хэрэглэгч';
      const r = commit((d) => { if (accept) acceptProposal(d, id, by); else declineProposal(d, id, by); return true; }, asStaff ? 'orders.confirm' : undefined);
      if (r) ok(accept ? 'Санал зөвшөөрөгдлөө' : 'Хүсэлт цуцлагдлаа', accept ? 'Бараа салбарт нөөцлөгдөж, захиалга баталгаажлаа.' : undefined);
      return !!r;
    },
    updateSettings(patch) { const r = commit((d) => { patch(d.settings); return true; }, 'settings.edit'); if (r) ok('Тохиргоо хадгалагдлаа'); return !!r; },
    updateBranch(b) { const r = commit((d) => { const i = d.branches.findIndex((x) => x.id === b.id); if (i < 0) throw new DomainError('Салбар олдсонгүй.'); d.branches[i] = { ...b }; return true; }, 'branches.edit'); if (r) ok('Салбарын мэдээлэл хадгалагдлаа'); return !!r; },
    markRead(id) { commit((d) => { const n = d.notifications.find((x) => x.id === id); if (n) n.read = true; }); },
    markAllRead() { commit((d) => { d.notifications.forEach((n) => (n.read = true)); }); },

    resetDemo() {
      const fresh = buildSeed();
      dbRepository.save(fresh);
      const client = { ...DEFAULT_CLIENT, activeStaffId: get().client.activeStaffId, demoBannerDismissed: get().client.demoBannerDismissed };
      clientRepository.save(client);
      set({ db: fresh, client, cartOpen: false });
      ok('Демо анхны төлөвт орлоо', 'Жишээ бараа, захиалга, үлдэгдэл шинээр үүслээ.');
    },
  };
});

// Keep several open tabs (e.g. storefront + admin side by side) in sync.
if (typeof window !== 'undefined') {
  dbRepository.subscribe((db) => { if (db.schema === SCHEMA_VERSION) useStore.setState({ db }); });
  clientRepository.subscribe((client) => useStore.setState({ client: { ...DEFAULT_CLIENT, ...client } }));
}

// ── Selectors & derived hooks ────────────────────────────────────────────────

export const useDB = () => useStore((s) => s.db);
export const useActiveStaff = () => useStore((s) => s.db.staff.find((x) => x.id === s.client.activeStaffId) ?? s.db.staff[0]);
export const useCan = (p: Permission) => can(useActiveStaff(), p);

export function usePublished() {
  const products = useStore((s) => s.db.products);
  return useMemo(() => products.filter((p) => p.status === 'published'), [products]);
}

export interface CartRow {
  line: CartLine;
  product: Product;
  color: Product['colors'][number];
  unitPrice: number;
  available: number;
  lineTotal: number;
}

export function useCart() {
  const db = useStore((s) => s.db);
  const cart = useStore((s) => s.client.cart);
  return useMemo(() => {
    const rows: CartRow[] = [];
    for (const line of cart) {
      const product = db.products.find((p) => p.id === line.productId);
      if (!product) continue;
      const color = product.colors.find((c) => c.id === line.colorId) ?? product.colors[0];
      const available = product.status === 'published' ? availableFor(db, vkey(product.id, color.id, line.size)) : 0;
      rows.push({ line, product, color, unitPrice: product.price, available, lineTotal: product.price * line.qty });
    }
    const subtotal = rows.reduce((s, r) => s + r.lineTotal, 0);
    const count = rows.reduce((s, r) => s + r.line.qty, 0);
    const issues = rows.filter((r) => r.available < r.line.qty);
    return { rows, subtotal, count, issues };
  }, [db, cart]);
}
