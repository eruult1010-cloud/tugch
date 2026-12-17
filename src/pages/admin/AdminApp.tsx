import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Presentation, Bell, BarChart3, Boxes, ClipboardList, Cog, Home, LayoutGrid, Menu, Package, Store, Users, Receipt, ExternalLink, ChevronDown, X, ShieldAlert } from 'lucide-react';
import { useActiveStaff, useStore } from '@/data/store';
import { useUI } from '@/data/ui';
import { ROLE_LABEL } from '@/data/permissions';
import { Monogram } from '@/components/brand/Logo';
import { Drawer } from '@/components/ui/Overlay';
import { href, type AdminPage, type Route } from '@/lib/router';
import { cn } from '@/lib/format';
import { EASE } from '@/lib/motion';
import Overview from './Overview';
import { OrderDetail, OrdersList } from './Orders';
import { ProductEditor, ProductsList } from './Products';
import Inventory from './Inventory';
import Sales from './Sales';
import Reports from './Reports';
import { Branches, Notifications, Settings, Staff } from './Org';

type NavItem = { page: AdminPage; label: string; icon: ReactNode; match?: AdminPage[] };
const GROUPS: { title: string; items: NavItem[] }[] = [
  { title: 'Ерөнхий', items: [
    { page: 'overview', label: 'Хянах самбар', icon: <LayoutGrid className="h-4 w-4" /> },
    { page: 'notifications', label: 'Мэдэгдэл', icon: <Bell className="h-4 w-4" /> },
  ] },
  { title: 'Борлуулалт', items: [
    { page: 'orders', label: 'Захиалга', icon: <ClipboardList className="h-4 w-4" />, match: ['order'] },
    { page: 'sales', label: 'Дэлгүүрийн борлуулалт', icon: <Receipt className="h-4 w-4" /> },
  ] },
  { title: 'Бараа', items: [
    { page: 'products', label: 'Бараа', icon: <Package className="h-4 w-4" />, match: ['product', 'product-new'] },
    { page: 'inventory', label: 'Үлдэгдэл', icon: <Boxes className="h-4 w-4" /> },
  ] },
  { title: 'Удирдлага', items: [
    { page: 'branches', label: 'Салбарууд', icon: <Store className="h-4 w-4" /> },
    { page: 'staff', label: 'Ажилтан ба эрх', icon: <Users className="h-4 w-4" /> },
    { page: 'reports', label: 'Тайлан', icon: <BarChart3 className="h-4 w-4" /> },
    { page: 'settings', label: 'Тохиргоо', icon: <Cog className="h-4 w-4" /> },
  ] },
];
const TABS: NavItem[] = [
  { page: 'overview', label: 'Самбар', icon: <LayoutGrid className="h-5 w-5" /> },
  { page: 'orders', label: 'Захиалга', icon: <ClipboardList className="h-5 w-5" />, match: ['order'] },
  { page: 'sales', label: 'Борлуулалт', icon: <Receipt className="h-5 w-5" /> },
  { page: 'inventory', label: 'Үлдэгдэл', icon: <Boxes className="h-5 w-5" /> },
];

const isActive = (n: NavItem, page: AdminPage) => n.page === page || !!n.match?.includes(page);

function useCounts() {
  const orders = useStore((s) => s.db.orders);
  const notes = useStore((s) => s.db.notifications);
  return { newOrders: orders.filter((o) => o.status === 'new').length, unread: notes.filter((n) => !n.read).length };
}

function StaffSwitcher({ compact }: { compact?: boolean }) {
  const staff = useStore((s) => s.db.staff);
  const me = useActiveStaff();
  const set = useStore((s) => s.setActiveStaff);
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen((v) => !v)} className={cn('flex w-full items-center gap-3 text-left', compact ? 'h-11 rounded-full pl-1 pr-2 hover:bg-ink/5' : 'border border-line p-2.5 hover:border-ink-faint')} aria-expanded={open} aria-label="Демо ажилтан солих">
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold', me.role === 'admin' ? 'bg-ink text-gold' : 'bg-gold-soft text-ink')}>{me.initials}</span>
        {!compact && <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{me.name}</span><span className="block text-xs text-ink-mute">{ROLE_LABEL[me.role]} · демо</span></span>}
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-ink-mute transition-transform', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div initial={{ opacity: 0, y: compact ? -6 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE }}
              className={cn('absolute z-50 w-64 border border-line bg-white p-1.5 shadow-float', compact ? 'right-0 top-12' : 'bottom-full left-0 mb-2')}>
              <p className="px-2.5 pb-1.5 pt-1 text-[11px] text-ink-mute">Демо эрх солигч — жинхэнэ нэвтрэлт биш</p>
              {staff.map((s) => (
                <button key={s.id} onClick={() => { set(s.id); setOpen(false); }} className={cn('flex w-full items-center justify-between rounded-xs px-2.5 py-2 text-sm', s.id === me.id ? 'bg-ivory font-semibold' : 'hover:bg-ivory')}>
                  <span>{s.name}</span><span className="text-xs text-ink-mute">{ROLE_LABEL[s.role]}</span>
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function SideNav({ page, onNavigate }: { page: AdminPage; onNavigate?: () => void }) {
  const { newOrders, unread } = useCounts();
  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Самбарын цэс">
      {GROUPS.map((g) => (
        <div key={g.title}>
          <p className="px-3 pb-2 text-[11px] font-semibold text-ink-faint">{g.title}</p>
          <ul className="space-y-0.5">
            {g.items.map((n) => {
              const on = isActive(n, page);
              const badge = n.page === 'orders' ? newOrders : n.page === 'notifications' ? unread : 0;
              return (
                <li key={n.page}>
                  <a href={href({ name: 'admin', page: n.page })} onClick={onNavigate} className={cn('relative flex h-10 items-center gap-3 rounded-xs px-3 text-sm transition-colors', on ? 'bg-ivory font-semibold text-ink' : 'text-ink-mute hover:bg-ivory/70 hover:text-ink')}>
                    {on && <motion.span layoutId="admin-nav" className="absolute inset-y-2 left-0 w-0.5 bg-gold" transition={{ duration: 0.35, ease: EASE }} />}
                    <span className={on ? 'text-ink' : 'text-ink-faint'}>{n.icon}</span>
                    <span className="flex-1">{n.label}</span>
                    {badge > 0 && <span className={cn('num flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold', n.page === 'orders' ? 'bg-gold text-ink' : 'bg-ink text-ivory')}>{badge}</span>}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

const TITLES: Record<AdminPage, string> = {
  overview: 'Хянах самбар', orders: 'Захиалга', order: 'Захиалга', products: 'Бараа', product: 'Бараа засах', 'product-new': 'Шинэ бараа',
  inventory: 'Үлдэгдэл', branches: 'Салбарууд', sales: 'Дэлгүүрийн борлуулалт', staff: 'Ажилтан ба эрх', notifications: 'Мэдэгдэл', reports: 'Тайлан', settings: 'Тохиргоо',
};

export default function AdminApp({ route }: { route: Route }) {
  const page = route.name === 'admin' ? route.page : 'overview';
  const id = route.name === 'admin' ? route.id : undefined;
  const [drawer, setDrawer] = useState(false);
  const { newOrders, unread } = useCounts();
  const me = useActiveStaff();
  useEffect(() => { document.body.classList.add('admin'); return () => document.body.classList.remove('admin'); }, []);

  let content: ReactNode;
  switch (page) {
    case 'overview': content = <Overview />; break;
    case 'orders': content = <OrdersList />; break;
    case 'order': content = <OrderDetail number={id ?? ''} />; break;
    case 'products': content = <ProductsList />; break;
    case 'product': content = <ProductEditor id={id} />; break;
    case 'product-new': content = <ProductEditor />; break;
    case 'inventory': content = <Inventory />; break;
    case 'sales': content = <Sales />; break;
    case 'reports': content = <Reports />; break;
    case 'branches': content = <Branches />; break;
    case 'staff': content = <Staff />; break;
    case 'notifications': content = <Notifications />; break;
    case 'settings': content = <Settings />; break;
  }

  return (
    <div className="min-h-screen bg-ivory text-ink">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] flex-col border-r border-line bg-white lg:flex">
        <a href={href({ name: 'admin', page: 'overview' })} className="flex h-16 items-center gap-3 border-b border-line px-5">
          <Monogram className="h-8 w-8" />
          <span className="leading-tight"><span className="block font-display text-lg tracking-[0.12em]">ТУГЧ</span><span className="block text-[11px] text-ink-mute">Ажилтны самбар</span></span>
          <span className="ml-auto border border-dashed border-gold-deep/60 px-1.5 text-[10px] font-semibold text-gold-deep">ДЕМО</span>
        </a>
        <SideNav page={page} />
        <div className="space-y-2 border-t border-line p-3">
          <StaffSwitcher />
          <a href={href({ name: 'home' })} className="flex h-9 items-center justify-center gap-2 text-xs font-semibold text-ink-mute hover:text-ink"><ExternalLink className="h-3.5 w-3.5" />Дэлгүүр рүү</a>
        </div>
      </aside>

      <div className="lg:pl-[256px]">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-line bg-ivory/90 backdrop-blur-md">
          <div className="flex h-14 items-center gap-2 px-3 sm:px-5 lg:h-16 lg:px-8">
            <button onClick={() => setDrawer(true)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-ink/5 lg:hidden" aria-label="Цэс"><Menu className="h-5 w-5" strokeWidth={1.6} /></button>
            <p className="min-w-0 flex-1 truncate text-sm font-semibold lg:text-base">{TITLES[page]}</p>
            <span className="hidden items-center gap-1.5 text-xs text-ink-mute md:flex"><ShieldAlert className="h-3.5 w-3.5 text-gold-deep" />Демо — өгөгдөл зөвхөн энэ хөтөчид</span>
            <button onClick={() => useUI.getState().setPresenter(true)} className="flex h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-gold-deep hover:bg-ink/5 lg:hidden" aria-label="Демо удирдлага"><Presentation className="h-4 w-4" /><span className="hidden xs:inline">Демо</span></button>
            <a href={href({ name: 'admin', page: 'notifications' })} className="relative flex h-11 w-11 items-center justify-center rounded-full hover:bg-ink/5" aria-label={`Мэдэгдэл${unread ? ` (${unread} шинэ)` : ''}`}>
              <Bell className="h-5 w-5" strokeWidth={1.6} />
              {unread > 0 && <motion.span key={unread} initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="num absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-ink">{unread}</motion.span>}
            </a>
            <div className="lg:hidden"><StaffSwitcher compact /></div>
          </div>
        </header>

        <motion.main key={`${page}-${id ?? ''}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}
          className="mx-auto max-w-[1360px] px-3 pb-28 pt-5 sm:px-5 lg:px-8 lg:pb-16 lg:pt-8">
          {content}
        </motion.main>
      </div>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Үндсэн хэсгүүд">
        {TABS.map((t) => {
          const on = isActive(t, page);
          return (
            <a key={t.page} href={href({ name: 'admin', page: t.page })} className={cn('relative flex h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold', on ? 'text-ink' : 'text-ink-faint')}>
              {on && <motion.span layoutId="tab-dot" className="absolute top-0 h-0.5 w-8 bg-gold" />}
              <span className="relative">{t.icon}{t.page === 'orders' && newOrders > 0 && <span className="num absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] text-ink">{newOrders}</span>}</span>
              {t.label}
            </a>
          );
        })}
        <button onClick={() => setDrawer(true)} className="flex h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold text-ink-faint"><Menu className="h-5 w-5" />Бусад</button>
      </nav>

      <Drawer open={drawer} onClose={() => setDrawer(false)} side="left" label="Самбарын цэс" tone="white" width="sm:w-[320px]">
        <div className="flex h-full flex-col">
          <div className="flex h-14 items-center justify-between border-b border-line px-4">
            <span className="flex items-center gap-2"><Monogram className="h-7 w-7" /><span className="text-sm font-semibold">Ажилтны самбар</span></span>
            <button onClick={() => setDrawer(false)} className="flex h-11 w-11 items-center justify-center" aria-label="Хаах"><X className="h-5 w-5" /></button>
          </div>
          <SideNav page={page} onNavigate={() => setDrawer(false)} />
          <div className="border-t border-line p-3 text-xs text-ink-mute">
            <p className="px-1 pb-2">{me.name} · {ROLE_LABEL[me.role]} (демо)</p>
            <a href={href({ name: 'home' })} className="flex h-10 items-center gap-2 px-1 font-semibold text-ink"><Home className="h-4 w-4" />Дэлгүүр рүү</a>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
