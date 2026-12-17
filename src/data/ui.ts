/** Ephemeral UI state (not persisted): overlays and catalogue filters. */
import { create } from 'zustand';
import { EMPTY_FILTERS, type CatalogFilters } from './domain/catalog';

interface UI {
  searchOpen: boolean;
  menuOpen: boolean;
  presenterOpen: boolean;
  /** "Buy now" bypasses the cart with a single line. */
  buyNow: { productId: string; colorId: string; size: number; qty: number } | null;
  setBuyNow(l: UI['buyNow']): void;
  /** Order number just submitted in this session (drives the success animation). */
  justPlaced: string | null;
  /** Orders unlocked on this device via number + phone check. */
  verified: string[];
  verify(n: string): void;
  filters: CatalogFilters;
  /** A search term waiting for the catalogue to mount/switch collection. */
  pendingQ: string | null;
  pendingAt: number;
  applySearch(term: string): void;
  /** Called by the catalogue when the collection changes. */
  enterCollection(): void;
  setSearch(open: boolean): void;
  setMenu(open: boolean): void;
  setPresenter(open: boolean): void;
  setFilters(patch: Partial<CatalogFilters>): void;
  resetFilters(keepSort?: boolean): void;
}

export const useUI = create<UI>()((set) => ({
  searchOpen: false,
  menuOpen: false,
  presenterOpen: false,
  buyNow: null,
  setBuyNow: (buyNow) => set({ buyNow }),
  justPlaced: null,
  verified: [],
  verify: (n) => set((s) => ({ verified: [...new Set([...s.verified, n])] })),
  filters: EMPTY_FILTERS,
  pendingQ: null,
  pendingAt: 0,
  applySearch: (term) => set((s) => ({ pendingQ: term, pendingAt: Date.now(), filters: { ...EMPTY_FILTERS, sort: s.filters.sort, q: term } })),
  // A search started < 1.5 s ago survives the collection switch it triggered; anything older is stale.
  enterCollection: () => set((s) => ({ filters: { ...EMPTY_FILTERS, sort: s.filters.sort, q: s.pendingQ && Date.now() - s.pendingAt < 1500 ? s.pendingQ : '' } })),
  setSearch: (searchOpen) => set({ searchOpen }),
  setMenu: (menuOpen) => set({ menuOpen }),
  setPresenter: (presenterOpen) => set({ presenterOpen }),
  setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
  resetFilters: (keepSort) => set((s) => ({ filters: { ...EMPTY_FILTERS, sort: keepSort ? s.filters.sort : EMPTY_FILTERS.sort } })),
}));
