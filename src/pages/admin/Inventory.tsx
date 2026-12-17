import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeftRight, BookOpen, Info, PackagePlus, Search } from 'lucide-react';
import { useCan, useDB, useStore } from '@/data/store';
import { avail, cell, parseKey, productAvailability, vkey } from '@/data/domain/inventory';
import type { MovementType } from '@/data/types';
import { Guard, PageHeader, Panel, Coverage } from '@/components/admin/ui';
import { InventoryMatrix } from '@/components/admin/InventoryMatrix';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Form';
import { Img } from '@/components/ui/Media';
import { Modal } from '@/components/ui/Overlay';
import { cn, ubDateTime } from '@/lib/format';

const MOVE: Record<MovementType, { label: string; tone: string }> = {
  receive: { label: 'Хүлээн авсан', tone: 'text-ok' },
  adjust: { label: 'Тооллого', tone: 'text-ink' },
  'transfer-out': { label: 'Шилжүүлж гаргасан', tone: 'text-ink' },
  'transfer-in': { label: 'Шилжиж ирсэн', tone: 'text-ok' },
  sale: { label: 'Дэлгүүрт зарсан', tone: 'text-ink' },
  reserve: { label: 'Захиалгад нөөцөлсөн', tone: 'text-info' },
  release: { label: 'Нөөц чөлөөлсөн', tone: 'text-info' },
  dispatch: { label: 'Захиалгаар гарсан', tone: 'text-ink' },
};

export default function Inventory() {
  const db = useDB();
  const receive = useStore((s) => s.receive);
  const transfer = useStore((s) => s.transfer);
  const canReceive = useCan('inventory.receive');
  const canTransfer = useCan('inventory.transfer');
  const [q, setQ] = useState('');
  const [pid, setPid] = useState(db.products[0]?.id);
  const product = db.products.find((p) => p.id === pid) ?? db.products[0];
  const [cid, setCid] = useState(product?.colors[0]?.id);
  const color = product?.colors.find((c) => c.id === cid) ?? product?.colors[0];
  const [modal, setModal] = useState<'receive' | 'transfer' | null>(null);
  const [form, setForm] = useState({ size: 0, branch: 'b1', to: 'b2', qty: 1, note: '' });
  const [logFilter, setLogFilter] = useState<'product' | 'all'>('product');

  const list = useMemo(() => db.products.filter((p) => !q.trim() || `${p.name} ${p.code}`.toLowerCase().includes(q.toLowerCase())), [db.products, q]);
  const log = useMemo(() => db.movements.filter((m) => logFilter === 'all' || parseKey(m.key).productId === product?.id).slice(0, 40), [db.movements, logFilter, product?.id]);

  if (!product || !color) return null;
  const open = (m: 'receive' | 'transfer') => { setForm({ size: product.sizes[0], branch: 'b1', to: 'b2', qty: 1, note: '' }); setModal(m); };
  const key = vkey(product.id, color.id, form.size);
  const srcFree = avail(cell(db, key, form.branch));

  return (
    <div>
      <PageHeader title="Үлдэгдэл" sub="Бараа × өнгө × хэмжээ × салбараар. Цаасан дэвтрийн оронд нэг дор, өөрчлөлт бүр бүртгэлтэй."
        actions={<>
          {canReceive ? <Button size="sm" icon={<PackagePlus className="h-4 w-4" />} onClick={() => open('receive')}>Бараа хүлээн авах</Button> : <Guard p="inventory.receive"><span /></Guard>}
          {canTransfer ? <Button size="sm" variant="quiet" icon={<ArrowLeftRight className="h-4 w-4" />} onClick={() => open('transfer')}>Салбар хооронд шилжүүлэх</Button> : null}
        </>} />

      <p className="mb-4 flex items-start gap-2 border border-dashed border-gold-deep/50 bg-gold-wash/60 px-4 py-3 text-xs leading-relaxed text-ink-mute">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" />
        <span><b className="text-ink">Демо хязгаарлалт:</b> энэ үлдэгдэл зөвхөн энэ хөтөч дээр хадгалагдана, өөр төхөөрөмжтэй синк хийгдэхгүй, олон ажилтан зэрэг засахад зориулсан бодит систем биш. Production хувилбарт сервер дээрх нэгдсэн мэдээллийн сантай, давхар хасалтаас хамгаалсан гүйлгээтэй ажиллана.</span>
      </p>

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <Panel className="lg:col-span-4" title="Бараа сонгох" pad={false}>
          <div className="border-b border-line p-3"><label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Нэр эсвэл код" className="field field-sm pl-9" aria-label="Бараа хайх" /></label></div>
          <ul className="scrollbar-thin max-h-[260px] divide-y divide-line overflow-y-auto lg:max-h-[560px]">
            {list.map((p) => {
              const a = productAvailability(db, p);
              return (
                <li key={p.id}>
                  <button onClick={() => { setPid(p.id); setCid(p.colors[0].id); }} className={cn('grid w-full grid-cols-[40px_1fr_auto] items-center gap-3 px-3 py-2.5 text-left transition-colors', p.id === product.id ? 'bg-ivory' : 'hover:bg-ivory/50')}>
                    <Img refKey={p.colors[0]?.images[0]} alt="" code={p.code} />
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{p.name}</span><span className="num text-xs text-ink-mute">{p.code} · {a.total} чөлөөт</span></span>
                    <Coverage value={a.coverage} min={db.settings.minSizeCoverage} />
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>

        <div className="space-y-4 lg:col-span-8 lg:space-y-6">
          <Panel title={<span>{product.name} <span className="num font-normal text-ink-mute">· {product.code}</span></span>} note="Хэмжээ × салбарын үлдэгдэл. Нөөцлөгдсөн тоо захиалгад хадгалагдаж байгааг илтгэнэ.">
            <div className="hscroll mb-4 gap-2">
              {product.colors.map((c) => (
                <button key={c.id} onClick={() => setCid(c.id)} className={cn('flex h-10 shrink-0 items-center gap-2 border px-3 text-sm', c.id === color.id ? 'border-ink bg-ivory font-semibold' : 'border-line hover:border-ink-faint')}>
                  <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: c.hex }} />{c.name}
                </button>
              ))}
            </div>
            <motion.div key={`${product.id}-${color.id}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <InventoryMatrix product={product} colorId={color.id} />
            </motion.div>
          </Panel>

          <Panel title={<span className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-gold-deep" />Дижитал дэвтэр</span>} note="Цаасан дэвтэрт гараар бичдэг хөдөлгөөн бүр автоматаар бүртгэгдэнэ — хэн, хэзээ, хаана"
            action={<select value={logFilter} onChange={(e) => setLogFilter(e.target.value as 'product' | 'all')} className="h-9 border border-line bg-white px-2 text-xs" aria-label="Дэвтрийн шүүлтүүр"><option value="product">Энэ бараа</option><option value="all">Бүх бараа</option></select>} pad={false}>
            {log.length ? (
              <div className="scrollbar-thin max-h-[420px] overflow-y-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead className="sticky top-0 bg-white text-left text-xs text-ink-mute"><tr className="border-b border-line"><th className="px-4 py-2 font-semibold">Огноо</th><th className="px-2 py-2 font-semibold">Үйлдэл</th><th className="px-2 py-2 font-semibold">Бараа</th><th className="px-2 py-2 font-semibold">Салбар</th><th className="px-2 py-2 text-right font-semibold">Тоо</th><th className="px-4 py-2 font-semibold">Хэн</th></tr></thead>
                  <tbody className="ledger">
                    {log.map((m) => {
                      const { productId, colorId, size } = parseKey(m.key);
                      const p = db.products.find((x) => x.id === productId);
                      return (
                        <tr key={m.id} className="h-11">
                          <td className="num whitespace-nowrap px-4 text-xs text-ink-mute">{ubDateTime(m.at)}</td>
                          <td className={cn('whitespace-nowrap px-2 text-xs font-semibold', MOVE[m.type].tone)}>{MOVE[m.type].label}{m.ref && <span className="num font-normal text-ink-faint"> · {m.ref}</span>}</td>
                          <td className="px-2 text-xs"><span className="line-clamp-1">{p?.name}</span><span className="text-ink-faint">{p?.colors.find((c) => c.id === colorId)?.name} · {size}</span></td>
                          <td className="whitespace-nowrap px-2 text-xs">{db.branches.find((b) => b.id === m.branchId)?.name}</td>
                          <td className={cn('num px-2 text-right font-semibold', m.qty > 0 ? 'text-ok' : 'text-ink')}>{m.qty > 0 ? '+' : ''}{m.qty}</td>
                          <td className="whitespace-nowrap px-4 text-xs text-ink-mute">{m.by}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <p className="px-5 py-8 text-sm text-ink-mute">Энэ барааны хөдөлгөөн одоогоор бүртгэгдээгүй.</p>}
          </Panel>
        </div>
      </div>

      <Modal open={modal === 'receive'} onClose={() => setModal(null)} size="sm" title="Бараа хүлээн авах" description={`${product.name} · ${color.name}`}
        footer={<><Button variant="ghost" onClick={() => setModal(null)}>Болих</Button><Button onClick={() => { if (receive(key, form.branch, form.qty, form.note || undefined)) setModal(null); }}>Бүртгэх</Button></>}>
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Select small label="Хэмжээ" value={form.size} onChange={(e) => setForm({ ...form, size: Number(e.target.value) })}>{product.sizes.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
            <Select small label="Салбар" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}>{db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select>
          </div>
          <Input small label="Тоо ширхэг" inputMode="numeric" value={String(form.qty)} onChange={(e) => setForm({ ...form, qty: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
          <Input small label="Тэмдэглэл" optional value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Жишээ: 12/11-ний ачаа" />
          <p className="text-xs text-ink-mute">Одоо энэ салбарт: <b className="num text-ink">{cell(db, key, form.branch).onHand}</b> ширхэг</p>
        </div>
      </Modal>
      <Modal open={modal === 'transfer'} onClose={() => setModal(null)} size="sm" title="Салбар хооронд шилжүүлэх" description={`${product.name} · ${color.name}`}
        footer={<><Button variant="ghost" onClick={() => setModal(null)}>Болих</Button><Button disabled={form.qty < 1 || form.qty > srcFree || form.branch === form.to} onClick={() => { if (transfer(key, form.branch, form.to, form.qty)) setModal(null); }}>Шилжүүлэх</Button></>}>
        <div className="grid gap-4">
          <Select small label="Хэмжээ" value={form.size} onChange={(e) => setForm({ ...form, size: Number(e.target.value) })}>{product.sizes.map((s) => <option key={s} value={s}>{s} — нийт {db.branches.reduce((a, b) => a + avail(cell(db, vkey(product.id, color.id, s), b.id)), 0)} чөлөөт</option>)}</Select>
          <div className="grid grid-cols-2 gap-3">
            <Select small label="Хаанаас" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}>{db.branches.map((b) => <option key={b.id} value={b.id}>{b.name} ({avail(cell(db, key, b.id))})</option>)}</Select>
            <Select small label="Хаашаа" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })}>{db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select>
          </div>
          <Input small label="Тоо ширхэг" inputMode="numeric" value={String(form.qty)} onChange={(e) => setForm({ ...form, qty: Number(e.target.value.replace(/\D/g, '')) || 0 })} error={form.qty > srcFree ? `Чөлөөт үлдэгдэл ${srcFree}` : form.branch === form.to ? 'Өөр салбар сонгоно уу' : null} />
        </div>
      </Modal>
    </div>
  );
}
