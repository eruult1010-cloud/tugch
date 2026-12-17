import type { CollectionKey } from '@/lib/router';
import type { ColorFamily, DemoDB, Product, ShoeType } from '../types';
import { productAvailability } from './inventory';

export const COLLECTION_LABEL: Record<CollectionKey, string> = {
  all: 'Бүх гутал',
  new: 'Шинээр ирсэн',
  women: 'Эмэгтэй',
  men: 'Эрэгтэй',
  kids: 'Хүүхэд',
  sport: 'Спорт',
  seasonal: 'Өвлийн цуглуулга',
};

export const COLLECTION_INTRO: Record<CollectionKey, string> = {
  all: 'Эмэгтэй, эрэгтэй, хүүхэд, спорт болон улирлын гутлыг нэг дороос.',
  new: 'Шинэ загвар өдөр бүр нэмэгддэг. Хамгийн сүүлд ирсэн бараанууд.',
  women: 'Гоёлын туфль, ботинк, өдөр тутмын пүүз хүртэл.',
  men: 'Ажил, гоёл, өдөр тутамд тохирох эрэгтэй гутал.',
  kids: 'Хөнгөн, тав тухтай, өмсөж тайлахад амар хүүхдийн гутал.',
  sport: 'Заал, гүйлт, өдөр тутмын хөдөлгөөнд зориулсан пүүз.',
  seasonal: 'Улаанбаатарын өвөлд зориулсан дулаан, бат бөх гутал.',
};

export const TYPE_LABEL: Record<ShoeType, string> = {
  heels: 'Өсгийт туфль',
  boots: 'Өндөр түрийтэй',
  'ankle-boots': 'Ботинк',
  'winter-boots': 'Өвлийн гутал',
  sneakers: 'Пүүз',
  sport: 'Спорт пүүз',
  loafers: 'Лофер',
  dress: 'Гоёлын туфль',
  flats: 'Хавтгай ултай',
  kids: 'Хүүхдийн гутал',
};

export const FAMILY_LABEL: Record<ColorFamily, string> = {
  black: 'Хар', white: 'Цагаан', brown: 'Хүрэн', beige: 'Шаргал', grey: 'Саарал',
  pink: 'Ягаан', red: 'Улаан', blue: 'Цэнхэр', green: 'Ногоон', silver: 'Мөнгөлөг',
};

export const FAMILY_SWATCH: Record<ColorFamily, string> = {
  black: '#1B1B1B', white: '#FFFFFF', brown: '#6B4429', beige: '#D8BF9C', grey: '#9A978F',
  pink: '#E7B7BF', red: '#9E2B25', blue: '#3B4E6B', green: '#4D5E45', silver: '#C9CACC',
};

export type SortKey = 'featured' | 'new' | 'price-asc' | 'price-desc';
export const SORT_LABEL: Record<SortKey, string> = {
  featured: 'Санал болгох',
  new: 'Шинэ нь эхэндээ',
  'price-asc': 'Үнэ: багаас их',
  'price-desc': 'Үнэ: ихээс бага',
};

export const PRICE_BANDS = [
  { id: 'u100', label: '100,000₮ хүртэл', min: 0, max: 99999 },
  { id: '100-150', label: '100,000–150,000₮', min: 100000, max: 150000 },
  { id: '150-200', label: '150,000–200,000₮', min: 150001, max: 200000 },
  { id: 'o200', label: '200,000₮-өөс дээш', min: 200001, max: Infinity },
] as const;

export interface CatalogFilters {
  q: string;
  types: ShoeType[];
  sizes: number[];
  families: ColorFamily[];
  prices: string[];
  inStock: boolean;
  sort: SortKey;
}

export const EMPTY_FILTERS: CatalogFilters = { q: '', types: [], sizes: [], families: [], prices: [], inStock: false, sort: 'featured' };

export function inCollection(p: Product, c: CollectionKey) {
  if (c === 'all') return true;
  if (c === 'new') return p.isNew;
  return p.collections.includes(c);
}

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();

export function searchText(p: Product) {
  return norm([p.name, p.code, TYPE_LABEL[p.type], ...p.colors.map((c) => c.name), ...p.collections.map((c) => COLLECTION_LABEL[c])].join(' '));
}

export function applyFilters(db: DemoDB, products: Product[], f: CatalogFilters): Product[] {
  const q = norm(f.q);
  const terms = q ? q.split(' ') : [];
  const bands = PRICE_BANDS.filter((b) => f.prices.includes(b.id));
  const res = products.filter((p) => {
    if (terms.length) { const t = searchText(p); if (!terms.every((w) => t.includes(w))) return false; }
    if (f.types.length && !f.types.includes(p.type)) return false;
    if (f.families.length && !p.colors.some((c) => f.families.includes(c.family))) return false;
    if (bands.length && !bands.some((b) => p.price >= b.min && p.price <= b.max)) return false;
    if (f.sizes.length || f.inStock) {
      const a = productAvailability(db, p);
      if (f.inStock && a.total === 0) return false;
      if (f.sizes.length && !f.sizes.some((s) => a.sizesInStock.includes(s))) return false;
    }
    return true;
  });
  const byDate = (a: Product, b: Product) => b.createdAt.localeCompare(a.createdAt);
  switch (f.sort) {
    case 'new': return res.sort(byDate);
    case 'price-asc': return res.sort((a, b) => a.price - b.price);
    case 'price-desc': return res.sort((a, b) => b.price - a.price);
    default: return res.sort((a, b) => Number(b.featured) - Number(a.featured) || Number(b.isNew) - Number(a.isNew) || byDate(a, b));
  }
}

export function activeFilterCount(f: CatalogFilters) {
  return f.types.length + f.sizes.length + f.families.length + f.prices.length + (f.inStock ? 1 : 0) + (f.q ? 1 : 0);
}
