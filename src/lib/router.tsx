/**
 * Minimal hash router.
 *
 * Every view is a plain `#name` (ASCII letters, digits, hyphens) so the URL can be
 * bookmarked, refreshed and navigated with browser back/forward on any static host,
 * including sandboxed previews that only forward simple hashes.
 *
 * Production note: when this moves to Next.js, `Route` maps 1:1 onto app-router paths
 * (e.g. { name: 'product', slug } -> /product/[slug]); only this file changes.
 */
import { createContext, useContext, useEffect, useMemo, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';

export type CollectionKey = 'all' | 'new' | 'women' | 'men' | 'kids' | 'sport' | 'seasonal';
export type HelpSection = 'order' | 'delivery' | 'exchange' | 'payment' | 'contact';
export type AdminPage =
  | 'overview' | 'orders' | 'order' | 'products' | 'product' | 'product-new' | 'inventory'
  | 'branches' | 'sales' | 'staff' | 'notifications' | 'reports' | 'settings';

export type Route =
  | { name: 'home' }
  | { name: 'shop'; collection: CollectionKey }
  | { name: 'product'; slug: string }
  | { name: 'cart' }
  | { name: 'checkout' }
  | { name: 'wishlist' }
  | { name: 'stores' }
  | { name: 'help'; section?: HelpSection }
  | { name: 'track' }
  | { name: 'order'; number: string }
  | { name: 'admin'; page: AdminPage; id?: string }
  | { name: 'notfound' };

const COLLECTIONS: CollectionKey[] = ['new', 'women', 'men', 'kids', 'sport', 'seasonal'];
const HELP: HelpSection[] = ['order', 'delivery', 'exchange', 'payment', 'contact'];
const ADMIN_SIMPLE: AdminPage[] = ['orders', 'products', 'inventory', 'branches', 'sales', 'staff', 'notifications', 'reports', 'settings'];

export function parseHash(raw: string): Route {
  const h = decodeURIComponent(raw.replace(/^#\/?/, '')).trim();
  if (!h || h === 'home') return { name: 'home' };
  if (h === 'shop') return { name: 'shop', collection: 'all' };
  if (h.startsWith('shop-')) {
    const c = h.slice(5) as CollectionKey;
    return COLLECTIONS.includes(c) ? { name: 'shop', collection: c } : { name: 'notfound' };
  }
  if (h.startsWith('p-')) return { name: 'product', slug: h.slice(2) };
  if (h === 'cart' || h === 'checkout' || h === 'wishlist' || h === 'stores' || h === 'track') return { name: h };
  if (h === 'help') return { name: 'help' };
  if (h.startsWith('help-')) {
    const s = h.slice(5) as HelpSection;
    return HELP.includes(s) ? { name: 'help', section: s } : { name: 'help' };
  }
  if (h.startsWith('order-')) return { name: 'order', number: h.slice(6) };
  if (h === 'admin') return { name: 'admin', page: 'overview' };
  if (h.startsWith('admin-')) {
    const rest = h.slice(6);
    if (rest === 'product-new') return { name: 'admin', page: 'product-new' };
    if (rest.startsWith('order-')) return { name: 'admin', page: 'order', id: rest.slice(6) };
    if (rest.startsWith('product-')) return { name: 'admin', page: 'product', id: rest.slice(8) };
    if ((ADMIN_SIMPLE as string[]).includes(rest)) return { name: 'admin', page: rest as AdminPage };
  }
  return { name: 'notfound' };
}

export function toHash(r: Route): string {
  switch (r.name) {
    case 'home': return 'home';
    case 'shop': return r.collection === 'all' ? 'shop' : `shop-${r.collection}`;
    case 'product': return `p-${r.slug}`;
    case 'help': return r.section ? `help-${r.section}` : 'help';
    case 'order': return `order-${r.number}`;
    case 'admin':
      if (r.page === 'overview') return 'admin';
      if (r.page === 'order' || r.page === 'product') return `admin-${r.page}-${r.id ?? ''}`;
      return `admin-${r.page}`;
    case 'notfound': return 'home';
    default: return r.name;
  }
}

export const href = (r: Route) => `#${toHash(r)}`;

export function navigate(to: Route | string, opts: { replace?: boolean } = {}) {
  const hash = typeof to === 'string' ? to.replace(/^#/, '') : toHash(to);
  if (opts.replace) {
    const url = `${location.pathname}${location.search}#${hash}`;
    history.replaceState(null, '', url);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else if (location.hash.replace(/^#/, '') === hash) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    location.hash = hash;
  }
}

const RouteCtx = createContext<Route>({ name: 'home' });

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    const onChange = () => {
      const next = parseHash(location.hash);
      setRoute(next);
      // Help sections scroll to their anchor; everything else starts at the top.
      if (next.name === 'help' && next.section) {
        requestAnimationFrame(() => document.getElementById(`help-${next.section}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return <RouteCtx.Provider value={route}>{children}</RouteCtx.Provider>;
}

export const useRoute = () => useContext(RouteCtx);

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: Route };
export function Link({ to, children, ...rest }: LinkProps) {
  const h = useMemo(() => href(to), [to]);
  return <a href={h} {...rest}>{children}</a>;
}

export function routeKey(r: Route) { return toHash(r); }
