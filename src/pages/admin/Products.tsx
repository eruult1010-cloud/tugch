import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, ExternalLink, ImagePlus, Images, Package, Plus, Search, Star, Trash2, Upload, X } from 'lucide-react';
import { useCan, useDB, useStore } from '@/data/store';
import { productAvailability, vkey } from '@/data/domain/inventory';
import { COLLECTION_LABEL, FAMILY_LABEL, TYPE_LABEL } from '@/data/domain/catalog';
import { IMAGES } from '@/data/images';
import type { Collection, ColorFamily, Product, ProductColor, ShoeType } from '@/data/types';
import { Coverage, Empty, Guard, PageHeader, Panel, Seg } from '@/components/admin/ui';
import { InventoryMatrix } from '@/components/admin/InventoryMatrix';
import { ProductCard } from '@/components/store/ProductCard';
import { Button } from '@/components/ui/Button';
import { Checkbox, Input, Select, Textarea, Toggle } from '@/components/ui/Form';
import { Img } from '@/components/ui/Media';
import { Modal } from '@/components/ui/Overlay';
import { href, navigate } from '@/lib/router';
import { cn, slugify, tug, uid } from '@/lib/format';
import { nowISO } from '@/lib/clock';
import { EASE } from '@/lib/motion';

export function ProductsList() {
  const db = useDB();
  const setStatus = useStore((s) => s.setProductStatus);
  const setPrice = useStore((s) => s.setPrice);
  const canPublish = useCan('products.publish');
  const canPrice = useCan('products.price');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'all' | 'published' | 'hidden'>('all');
  const [col, setCol] = useState<'all' | Collection>('all');
  const rows = useMemo(() => db.products.filter((p) => (tab === 'all' || p.status === tab) && (col === 'all' || p.collections.includes(col)) &&
    (!q.trim() || `${p.name} ${p.code}`.toLowerCase().includes(q.trim().toLowerCase()))), [db.products, tab, col, q]);

  return (
    <div>
      <PageHeader title="Бараа" sub={`${db.products.length} бараа · ${db.products.filter((p) => p.status === 'published').length} нийтлэгдсэн. Үнэ, төлөвийн өөрчлөлт дэлгүүрт шууд тусна.`}
        actions={<Guard p="products.create"><Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => navigate({ name: 'admin', page: 'product-new' })}>Шинэ бараа</Button></Guard>} />
      <Panel pad={false}>
        <Seg value={tab} onChange={setTab} className="px-2" options={[
          { v: 'all', label: 'Бүгд', count: db.products.length },
          { v: 'published', label: 'Нийтлэгдсэн', count: db.products.filter((p) => p.status === 'published').length },
          { v: 'hidden', label: 'Нуусан', count: db.products.filter((p) => p.status === 'hidden').length },
        ]} />
        <div className="grid gap-2 border-b border-line p-3 sm:grid-cols-[1fr_220px] sm:p-4">
          <label className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Нэр эсвэл код" className="field field-sm pl-9" aria-label="Бараа хайх" /></label>
          <Select small value={col} onChange={(e) => setCol(e.target.value as typeof col)} aria-label="Ангилал"><option value="all">Бүх ангилал</option>{(['women', 'men', 'kids', 'sport', 'seasonal'] as Collection[]).map((c) => <option key={c} value={c}>{COLLECTION_LABEL[c]}</option>)}</Select>
        </div>
        {rows.length ? (
          <ul className="divide-y divide-line">
            <li className="hidden grid-cols-[56px_1fr_150px_90px_110px_130px_40px] items-center gap-4 px-5 py-2.5 text-xs font-semibold text-ink-mute lg:grid">
              <span /><span>Бараа</span><span>Үнэ</span><span className="text-right">Чөлөөт</span><span>Хэмжээ</span><span>Дэлгүүрт</span><span />
            </li>
            <AnimatePresence initial={false}>
              {rows.map((p) => {
                const a = productAvailability(db, p);
                return (
                  <motion.li key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="grid grid-cols-[56px_1fr] items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-5 lg:grid-cols-[56px_1fr_150px_90px_110px_130px_40px]">
                    <a href={href({ name: 'admin', page: 'product', id: p.id })} className="w-14 row-span-2 lg:row-span-1"><Img refKey={p.colors[0]?.images[0]} alt={p.name} code={p.code} /></a>
                    <div className="min-w-0">
                      <a href={href({ name: 'admin', page: 'product', id: p.id })} className="block truncate text-sm font-semibold hover:underline">{p.name}</a>
                      <p className="text-xs text-ink-mute"><span className="num">{p.code}</span> · {TYPE_LABEL[p.type]} · {p.colors.length} өнгө{p.sample && <span className="text-ink-faint"> · жишээ</span>}</p>
                    </div>
                    <div className="col-start-2 flex flex-wrap items-center gap-x-5 gap-y-2 lg:contents">
                      <PriceCell value={p.price} editable={canPrice} onSave={(v) => setPrice(p.id, v)} />
                      <span className="num text-sm lg:text-right"><span className="text-xs text-ink-mute lg:hidden">Чөлөөт </span>{a.total}</span>
                      <Coverage value={a.coverage} min={db.settings.minSizeCoverage} />
                      <div className="w-[130px]">{canPublish ? <Toggle checked={p.status === 'published'} onChange={(v) => setStatus(p.id, v ? 'published' : 'hidden')} label={<span className={cn('text-xs font-semibold', p.status === 'published' ? 'text-ok' : 'text-ink-mute')}>{p.status === 'published' ? 'Нийтэлсэн' : 'Нуусан'}</span>} /> : <span className="text-xs text-ink-mute">{p.status === 'published' ? 'Нийтэлсэн' : 'Нуусан'}</span>}</div>
                      <a href={href({ name: 'product', slug: p.slug })} title="Дэлгүүрт харах" className={cn('hidden h-9 w-9 items-center justify-center rounded-full hover:bg-ivory lg:flex', p.status !== 'published' && 'pointer-events-none opacity-30')}><ExternalLink className="h-4 w-4" /></a>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        ) : <Empty icon={<Package className="h-8 w-8" />} title="Бараа олдсонгүй" body="Хайлт эсвэл шүүлтүүрээ өөрчилнө үү." />}
      </Panel>
    </div>
  );
}

function PriceCell({ value, editable, onSave }: { value: number; editable: boolean; onSave: (v: number) => void }) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState(String(value));
  if (!editable) return <span className="num text-sm font-semibold">{tug(value)}</span>;
  return edit ? (
    <form className="flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); const n = Number(v.replace(/\D/g, '')); if (n > 0 && n !== value) onSave(n); setEdit(false); }}>
      <input autoFocus inputMode="numeric" value={v} onChange={(e) => setV(e.target.value.replace(/[^\d]/g, ''))} onBlur={(e) => e.currentTarget.form?.requestSubmit()} onKeyDown={(e) => e.key === 'Escape' && setEdit(false)}
        className="num h-9 w-[110px] border border-ink bg-white px-2 text-sm font-semibold focus:outline-none" style={{ fontSize: 14 }} aria-label="Шинэ үнэ" />
      <span className="text-sm">₮</span>
    </form>
  ) : (
    <button onClick={() => { setV(String(value)); setEdit(true); }} className="num group flex h-9 items-center gap-1.5 text-sm font-semibold" title="Үнэ засах">
      {tug(value)}<span className="text-[10px] font-normal text-ink-faint opacity-0 transition-opacity group-hover:opacity-100">засах</span>
    </button>
  );
}

const TYPES = Object.keys(TYPE_LABEL) as ShoeType[];
const FAMILIES = Object.keys(FAMILY_LABEL) as ColorFamily[];
const ALL_SIZES = Array.from({ length: 21 }, (_, i) => 26 + i);
const PRESETS = [{ l: 'Эмэгтэй 35–40', s: [35, 36, 37, 38, 39, 40] }, { l: 'Эрэгтэй 39–45', s: [39, 40, 41, 42, 43, 44, 45] }, { l: 'Спорт 36–44', s: [36, 37, 38, 39, 40, 41, 42, 43, 44] }, { l: 'Хүүхэд 26–34', s: [26, 27, 28, 29, 30, 31, 32, 33, 34] }];

function blank(counter: number): Product {
  const t = nowISO();
  return {
    id: uid('p'), slug: '', code: `TG-N${String(counter).padStart(3, '0')}`, name: '', audience: 'women', collections: ['women'], type: 'heels', price: 0,
    description: '', features: [], colors: [{ id: 'c1', name: 'Хар', hex: '#1B1B1B', family: 'black', images: [] }], sizes: [35, 36, 37, 38, 39, 40],
    status: 'published', isNew: true, featured: false, createdAt: t, updatedAt: t, sample: false,
  };
}

/** Downscale an uploaded photo so it fits comfortably in local demo storage. */
function readImage(file: File, max = 1100): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('read')); };
    img.src = url;
  });
}

export function ProductEditor({ id }: { id?: string }) {
  const db = useDB();
  const existing = id ? db.products.find((p) => p.id === id) : undefined;
  const save = useStore((s) => s.saveProduct);
  const toast = useStore((s) => s.toast);
  const canPrice = useCan('products.price');
  const canPublish = useCan('products.publish');
  const canEdit = useCan('products.edit');
  const canCreate = useCan('products.create');
  const [p, setP] = useState<Product>(() => existing ? structuredClone(existing) : blank(db.products.filter((x) => !x.sample).length + 1));
  const [stock, setStock] = useState<Record<string, number>>({});
  const [activeColor, setActiveColor] = useState(p.colors[0]?.id);
  const [library, setLibrary] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadFor, setUploadFor] = useState<string | null>(null);
  const isNew = !existing;
  const dirty = JSON.stringify(p) !== JSON.stringify(existing) || Object.values(stock).some(Boolean);

  if (id && !existing) return <Empty title="Бараа олдсонгүй" action={<Button onClick={() => navigate({ name: 'admin', page: 'products' })}>Бараа</Button>} />;
  if (isNew && !canCreate) return <Panel><Guard p="products.create"><span /></Guard><p className="mt-2 text-sm text-ink-mute">Модератор шинэ бараа нэмэх эрхгүй. Дээд талын ажилтан солигчоор админ сонгоно уу.</p></Panel>;

  const up = (patch: Partial<Product>) => setP((x) => ({ ...x, ...patch }));
  const upColor = (cid: string, patch: Partial<ProductColor>) => setP((x) => ({ ...x, colors: x.colors.map((c) => (c.id === cid ? { ...c, ...patch } : c)) }));
  const addColor = () => { const c: ProductColor = { id: `c${Date.now().toString(36)}`, name: 'Шинэ өнгө', hex: '#8C877C', family: 'grey', images: [] }; setP((x) => ({ ...x, colors: [...x.colors, c] })); setActiveColor(c.id); };
  const toggleColl = (c: Collection) => up({ collections: p.collections.includes(c) ? p.collections.filter((x) => x !== c) : [...p.collections, c] });
  const toggleSize = (s: number) => up({ sizes: p.sizes.includes(s) ? p.sizes.filter((x) => x !== s) : [...p.sizes, s].sort((a, b) => a - b) });

  const onFiles = async (files: FileList | null) => {
    const target = uploadFor ?? activeColor;
    if (!files || !target) return;
    try {
      const urls = await Promise.all([...files].slice(0, 4).map((f) => readImage(f)));
      const c = p.colors.find((x) => x.id === target);
      if (c) upColor(target, { images: [...c.images, ...urls].slice(0, 5) });
    } catch { toast({ kind: 'error', title: 'Зураг уншиж чадсангүй', body: 'JPG эсвэл PNG файл сонгоно уу.' }); }
    if (fileRef.current) fileRef.current.value = '';
  };

  const onSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 350));
    const draft: Product = { ...p, slug: p.slug || slugify(p.name), features: p.features.filter(Boolean) };
    const entries = Object.entries(stock).filter(([, q]) => q > 0).map(([k, qty]) => { const [cid, size, branchId] = k.split('|'); return { key: vkey(draft.id, cid, Number(size)), branchId, qty }; });
    const ok = save(draft, entries);
    setSaving(false);
    if (ok) { setStock({}); if (isNew) navigate({ name: 'admin', page: 'product', id: draft.id }, { replace: true }); }
  };

  const color = p.colors.find((c) => c.id === activeColor) ?? p.colors[0];
  const liveProduct = existing ? db.products.find((x) => x.id === existing.id)! : null;

  return (
    <div>
      <a href={href({ name: 'admin', page: 'products' })} className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-mute hover:text-ink"><ArrowLeft className="h-4 w-4" />Бараа</a>
      <PageHeader title={isNew ? 'Шинэ бараа' : p.name || 'Бараа'} sub={isNew ? 'Зураг, өнгө, хэмжээ, анхны үлдэгдлээ оруулаад хадгална — нийтэлбэл дэлгүүрт шууд гарна.' : <span className="num">{p.code}{existing?.sample && ' · жишээ бараа'}</span>}
        actions={!isNew && existing?.status === 'published' ? <a href={href({ name: 'product', slug: existing.slug })} className="inline-flex h-10 items-center gap-2 border border-line bg-white px-3 text-xs font-semibold hover:border-ink-faint"><ExternalLink className="h-3.5 w-3.5" />Дэлгүүрт харах</a> : undefined} />

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="space-y-4 lg:col-span-8 lg:space-y-6">
          <Panel title="Үндсэн мэдээлэл">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Input small label="Нэр" value={p.name} onChange={(e) => up({ name: e.target.value })} placeholder="Жишээ: Арьсан челси ботинк" disabled={!canEdit} /></div>
              <Input small label="Код" value={p.code} onChange={(e) => up({ code: e.target.value.toUpperCase() })} disabled={!canEdit} />
              <div>
                <Input small label={<span className="flex items-center gap-2">Үнэ {!canPrice && <span className="text-[11px] font-normal text-ink-faint">· админ эрх</span>}</span>} inputMode="numeric" suffix="₮" value={p.price ? String(p.price) : ''} onChange={(e) => up({ price: Number(e.target.value.replace(/\D/g, '')) })} disabled={!canPrice} placeholder="0" />
              </div>
              <Select small label="Төрөл" value={p.type} onChange={(e) => up({ type: e.target.value as ShoeType })} disabled={!canEdit}>{TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}</Select>
              <Select small label="Хэнд" value={p.audience} onChange={(e) => up({ audience: e.target.value as Product['audience'] })} disabled={!canEdit}><option value="women">Эмэгтэй</option><option value="men">Эрэгтэй</option><option value="kids">Хүүхэд</option><option value="unisex">Хүйс харгалзахгүй</option></Select>
              <div className="sm:col-span-2"><Textarea label="Тайлбар" value={p.description} onChange={(e) => up({ description: e.target.value })} rows={3} placeholder="Загвар, материал, хэзээ өмсөхөд тохиромжтой…" disabled={!canEdit} /></div>
              <div className="sm:col-span-2"><Input small label="Онцлог (таслалаар)" value={p.features.join(', ')} onChange={(e) => up({ features: e.target.value.split(',').map((s) => s.trimStart()) })} placeholder="Өсгийн өндөр: 7 см, Дулаан доторлогоо" disabled={!canEdit} /></div>
            </div>
            <div className="mt-5 border-t border-line pt-4">
              <p className="mb-1 text-sm font-semibold">Ангилал</p>
              <div className="flex flex-wrap gap-x-5">{(['women', 'men', 'kids', 'sport', 'seasonal'] as Collection[]).map((c) => <Checkbox key={c} checked={p.collections.includes(c)} onChange={() => toggleColl(c)} disabled={!canEdit}>{COLLECTION_LABEL[c]}</Checkbox>)}</div>
              <div className="flex flex-wrap gap-x-5">
                <Checkbox checked={p.isNew} onChange={(v) => up({ isNew: v })} disabled={!canEdit}>“Шинэ” гэж тэмдэглэх</Checkbox>
                <Checkbox checked={p.featured} onChange={(v) => up({ featured: v })} disabled={!canEdit}>Нүүр хуудсанд онцлох</Checkbox>
              </div>
            </div>
          </Panel>

          <Panel title="Өнгө ба зураг" note="Өнгө бүр өөрийн зурагтай. Эхний зураг үндсэн зураг болно." action={canEdit && <Button size="sm" variant="quiet" icon={<Plus className="h-4 w-4" />} onClick={addColor}>Өнгө нэмэх</Button>}>
            <div className="hscroll -mx-1 mb-4 gap-2 px-1">
              {p.colors.map((c) => (
                <button key={c.id} onClick={() => setActiveColor(c.id)} className={cn('flex h-10 shrink-0 items-center gap-2 border px-3 text-sm', c.id === color?.id ? 'border-ink bg-ivory font-semibold' : 'border-line hover:border-ink-faint')}>
                  <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: c.hex }} />{c.name}<span className="num text-xs text-ink-faint">{c.images.length}</span>
                </button>
              ))}
            </div>
            {color && (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={color.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }}>
                  <div className="grid gap-3 sm:grid-cols-[1fr_96px_1fr_auto] sm:items-end">
                    <Input small label="Өнгөний нэр" value={color.name} onChange={(e) => upColor(color.id, { name: e.target.value })} disabled={!canEdit} />
                    <label className="block"><span className="mb-1.5 block text-sm font-semibold">Өнгө</span><input type="color" value={color.hex} onChange={(e) => upColor(color.id, { hex: e.target.value })} disabled={!canEdit} className="h-10 w-full cursor-pointer border border-line-strong bg-white p-1" aria-label="Өнгө сонгох" /></label>
                    <Select small label="Шүүлтүүрийн бүлэг" value={color.family} onChange={(e) => upColor(color.id, { family: e.target.value as ColorFamily })} disabled={!canEdit}>{FAMILIES.map((f) => <option key={f} value={f}>{FAMILY_LABEL[f]}</option>)}</Select>
                    {canEdit && p.colors.length > 1 && (!existing || !existing.colors.some((c) => c.id === color.id)) && <Button size="sm" variant="ghost" onClick={() => { setP((x) => ({ ...x, colors: x.colors.filter((c) => c.id !== color.id) })); setActiveColor(p.colors[0].id); }} aria-label="Өнгө хасах"><Trash2 className="h-4 w-4" /></Button>}
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {color.images.map((im, i) => (
                      <div key={im.slice(-24) + i} className="group relative">
                        <Img refKey={im} alt="" code={p.code} />
                        {i === 0 && <span className="absolute left-1 top-1 bg-ink px-1.5 py-0.5 text-[9px] font-semibold text-ivory">Үндсэн</span>}
                        {canEdit && (
                          <div className="absolute inset-x-1 bottom-1 flex justify-end gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                            {i > 0 && <button onClick={() => upColor(color.id, { images: [im, ...color.images.filter((_, k) => k !== i)] })} className="flex h-8 w-8 items-center justify-center bg-white/95 shadow-hair" aria-label="Үндсэн болгох"><Star className="h-3.5 w-3.5" /></button>}
                            <button onClick={() => upColor(color.id, { images: color.images.filter((_, k) => k !== i) })} className="flex h-8 w-8 items-center justify-center bg-white/95 shadow-hair" aria-label="Зураг хасах"><X className="h-3.5 w-3.5" /></button>
                          </div>
                        )}
                      </div>
                    ))}
                    {canEdit && color.images.length < 5 && (
                      <>
                        <button onClick={() => { setUploadFor(color.id); fileRef.current?.click(); }} className="flex aspect-square flex-col items-center justify-center gap-1.5 border border-dashed border-line-strong bg-ivory/50 text-xs text-ink-mute hover:border-ink hover:text-ink"><Upload className="h-5 w-5" strokeWidth={1.4} />Зураг оруулах</button>
                        <button onClick={() => setLibrary(color.id)} className="flex aspect-square flex-col items-center justify-center gap-1.5 border border-dashed border-line-strong bg-ivory/50 text-xs text-ink-mute hover:border-ink hover:text-ink"><Images className="h-5 w-5" strokeWidth={1.4} />Сангаас сонгох</button>
                      </>
                    )}
                  </div>
                  <p className="mt-3 text-xs text-ink-mute">Утсаар авсан зургийг шууд оруулж болно — 1100px хүртэл багасгаж хадгална (демо: зөвхөн энэ хөтөчид).</p>
                </motion.div>
              </AnimatePresence>
            )}
            <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
          </Panel>

          <Panel title="Хэмжээ (EU)" note="Энэ загварт байх хэмжээнүүд">
            <div className="mb-3 flex flex-wrap gap-2">{PRESETS.map((pr) => <button key={pr.l} disabled={!canEdit} onClick={() => up({ sizes: pr.s })} className="h-8 border border-line px-2.5 text-xs hover:border-ink disabled:opacity-40">{pr.l}</button>)}</div>
            <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(11,minmax(0,1fr))]">
              {ALL_SIZES.map((s) => {
                const on = p.sizes.includes(s);
                const locked = !!existing?.sizes.includes(s);
                return <button key={s} disabled={!canEdit || (locked && on)} onClick={() => toggleSize(s)} aria-pressed={on} title={locked && on ? 'Үлдэгдэлтэй хэмжээг хасахгүй' : undefined}
                  className={cn('num h-10 border text-sm transition-colors', on ? 'border-ink bg-ink text-ivory' : 'border-line bg-white hover:border-ink', locked && on && 'cursor-default')}>{s}</button>;
              })}
            </div>
          </Panel>

          {isNew ? (
            <Panel title="Анхны үлдэгдэл" note="Хэмжээ тус бүрийн тоог салбараар оруулна — хадгалахад “хүлээн авсан” гэж бүртгэгдэнэ">
              {color && p.sizes.length ? (
                <div className="scrollbar-thin overflow-x-auto">
                  <p className="mb-2 text-xs text-ink-mute">Өнгө: <b className="text-ink">{color.name}</b> (дээрх өнгөний товчоор солино)</p>
                  <table className="w-full min-w-[380px] text-sm">
                    <thead><tr className="text-xs text-ink-mute"><th className="w-16 pb-2 text-left font-semibold">Хэмжээ</th>{db.branches.map((b) => <th key={b.id} className="pb-2 font-semibold">{b.name}</th>)}</tr></thead>
                    <tbody>
                      {p.sizes.map((s) => (
                        <tr key={s}>
                          <th className="num py-1 text-left font-semibold">{s}</th>
                          {db.branches.map((b) => { const k = `${color.id}|${s}|${b.id}`; return (
                            <td key={b.id} className="px-1 py-1"><input inputMode="numeric" aria-label={`${s} хэмжээ ${b.name}`} value={stock[k] ? String(stock[k]) : ''} placeholder="0" onChange={(e) => setStock((x) => ({ ...x, [k]: Number(e.target.value.replace(/\D/g, '').slice(0, 3)) }))} className="num h-10 w-full border border-line bg-white text-center text-sm focus:border-ink focus:outline-none" style={{ fontSize: 14 }} /></td>
                          ); })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => setStock((x) => { const n = { ...x }; p.sizes.forEach((s) => { n[`${color.id}|${s}|b1`] = 2; }); return n; })} className="h-8 border border-line px-2.5 text-xs hover:border-ink">Салбар 1-д хэмжээ бүрээс 2</button>
                    <button onClick={() => setStock((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith(color.id))))} className="h-8 px-2.5 text-xs text-ink-mute hover:text-ink">Цэвэрлэх</button>
                  </div>
                </div>
              ) : <p className="text-sm text-ink-mute">Эхлээд хэмжээ сонгоно уу.</p>}
            </Panel>
          ) : liveProduct && color && liveProduct.colors.some((c) => c.id === color.id) ? (
            <Panel title="Үлдэгдэл — хэмжээ × салбар" note={`Өнгө: ${color.name}. Хүлээн авах, шилжүүлэх үйлдлийг “Үлдэгдэл” хэсгээс хийнэ.`} action={<a href={href({ name: 'admin', page: 'inventory' })} className="text-xs font-semibold link-u-on">Үлдэгдэл</a>}>
              <InventoryMatrix product={liveProduct} colorId={color.id} />
            </Panel>
          ) : null}
        </div>

        <div className="lg:col-span-4">
          <div className="space-y-4 lg:sticky lg:top-24">
            <Panel title="Нийтлэх">
              {canPublish ? <Toggle checked={p.status === 'published'} onChange={(v) => up({ status: v ? 'published' : 'hidden' })} label={<span><b className="font-semibold">{p.status === 'published' ? 'Дэлгүүрт харагдана' : 'Нуусан'}</b><span className="block text-xs text-ink-mute">Хадгалахад шууд хэрэгжинэ</span></span>} /> : <Guard p="products.publish"><span /></Guard>}
              {liveProduct && (() => { const a = productAvailability(db, liveProduct); return a.coverage < db.settings.minSizeCoverage ? <p className="mt-3 bg-warn-wash px-3 py-2 text-xs text-warn">Хэмжээний бүрдэл {Math.round(a.coverage * 100)}% — нийтлэхийн өмнө үлдэгдлээ нөхөхийг зөвлөж байна.</p> : null; })()}
              <Button block className="mt-4" loading={saving} disabled={!dirty || !canEdit} onClick={onSave} icon={<Check className="h-4 w-4" />}>{isNew ? 'Бараа нэмэх' : 'Хадгалах'}</Button>
              {!dirty && !isNew && <p className="mt-2 text-center text-xs text-ink-faint">Өөрчлөлт алга</p>}
            </Panel>
            <div>
              <p className="mb-2 text-xs font-semibold text-ink-mute">Дэлгүүрт ингэж харагдана</p>
              <div className="pointer-events-none max-w-[280px] bg-ivory p-3">
                <ProductCard preview product={{ ...p, name: p.name || 'Барааны нэр', slug: p.slug || 'preview' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal open={!!library} onClose={() => setLibrary(null)} size="lg" title="Зургийн сан" description="Түр жишээ зургууд. Эзэмшигчийн бодит зургийг “Зураг оруулах”-аар нэмнэ.">
        {Object.keys(IMAGES).length ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {Object.keys(IMAGES).filter((k) => !k.startsWith('ed-')).map((k) => {
              const c = p.colors.find((x) => x.id === library);
              const on = !!c?.images.includes(k);
              return (
                <button key={k} onClick={() => c && upColor(c.id, { images: on ? c.images.filter((x) => x !== k) : [...c.images, k].slice(0, 5) })} className={cn('relative outline outline-2 outline-offset-2', on ? 'outline-ink' : 'outline-transparent')}>
                  <Img refKey={k} alt="" />
                  {on && <span className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-ivory"><Check className="h-3.5 w-3.5" /></span>}
                </button>
              );
            })}
          </div>
        ) : <Empty icon={<ImagePlus className="h-8 w-8" />} title="Санд зураг алга" body="“Зураг оруулах” товчоор утас, компьютерээс зураг нэмнэ үү." />}
      </Modal>
    </div>
  );
}
