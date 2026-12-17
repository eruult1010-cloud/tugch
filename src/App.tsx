import { lazy, Suspense, useEffect } from 'react';
import { motion } from 'framer-motion';
import { routeKey, useRoute, type Route } from './lib/router';
import { DemoRibbon, AnnouncementBar, Header, MobileMenu } from './components/store/StoreChrome';
import { Footer } from './components/store/Footer';
import { CartDrawer } from './components/store/CartDrawer';
import { SearchOverlay } from './components/store/SearchOverlay';
import { Toasts } from './components/ui/Toasts';
import { Presenter } from './components/demo/Presenter';
import { COLLECTION_LABEL } from './data/domain/catalog';
import { useStore } from './data/store';
import Home from './pages/store/Home';
import Shop from './pages/store/Shop';
import ProductPage from './pages/store/Product';
import CartPage from './pages/store/Cart';
import Checkout from './pages/store/Checkout';
import OrderStatus from './pages/store/OrderStatus';
import { Track, Wishlist } from './pages/store/Account';
import { Help, Stores } from './pages/store/Info';
// The staff dashboard is a separate chunk so shoppers never download it.
const AdminApp = lazy(() => import('./pages/admin/AdminApp'));

function title(r: Route, productName?: string) {
  const base = 'ТУГЧ гутлын дэлгүүр';
  switch (r.name) {
    case 'shop': return `${COLLECTION_LABEL[r.collection]} — ${base}`;
    case 'product': return `${productName ?? 'Бараа'} — ${base}`;
    case 'cart': return `Сагс — ${base}`;
    case 'checkout': return `Захиалах — ${base}`;
    case 'order': return `${r.number} — ${base}`;
    case 'admin': return 'ТУГЧ · Ажилтны самбар (демо)';
    default: return `${base} — Алхам бүрд өөрийн өнгө төрх`;
  }
}

function StorePage({ route }: { route: Route }) {
  switch (route.name) {
    case 'home': return <Home />;
    case 'shop': return <Shop collection={route.collection} />;
    case 'product': return <ProductPage slug={route.slug} />;
    case 'cart': return <CartPage />;
    case 'order': return <OrderStatus number={route.number} />;
    case 'wishlist': return <Wishlist />;
    case 'track': return <Track />;
    case 'stores': return <Stores />;
    case 'help': return <Help section={route.section} />;
    default: return <Home />;
  }
}

export default function App() {
  const route = useRoute();
  const productName = useStore((s) => (route.name === 'product' ? s.db.products.find((p) => p.slug === route.slug)?.name : undefined));
  useEffect(() => { document.title = title(route, productName); }, [route, productName]);
  // Help sections share one page; key on the page, not the anchor, so the page doesn't remount.
  const key = route.name === 'help' ? 'help' : routeKey(route);

  if (route.name === 'admin') {
    return (<><Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-ink-mute">Самбар ачаалж байна…</div>}><AdminApp route={route} /></Suspense><Toasts /><Presenter /></>);
  }
  if (route.name === 'checkout') {
    return (<><motion.main key="checkout" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}><Checkout /></motion.main><Toasts /><Presenter /></>);
  }
  return (
    <>
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory">Үндсэн агуулга руу</a>
      <DemoRibbon />
      <AnnouncementBar />
      <Header />
      <motion.main id="main" tabIndex={-1} key={key} className="min-h-[70vh] focus:outline-none" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
        <StorePage route={route} />
      </motion.main>
      <Footer />
      <CartDrawer />
      <SearchOverlay />
      <MobileMenu />
      <Toasts />
      <Presenter />
    </>
  );
}
