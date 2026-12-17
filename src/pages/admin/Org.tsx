import { Fragment, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Check, CheckCheck, CreditCard, KeyRound, Minus, Package, Plus, RotateCcw, ShoppingBag, Store, Trash2, AlertTriangle, X } from 'lucide-react';
import { useActiveStaff, useCan, useDB, useStore } from '@/data/store';
import { byBranch } from '@/data/domain/reports';
import { PERMISSION_GROUPS, ROLE_LABEL, can } from '@/data/permissions';
import type { Branch, NotificationKind, StoreSettings } from '@/data/types';
import { Empty, Guard, PageHeader, Panel, Seg } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Toggle } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Overlay';
import { cn, phoneFmt, relativeTime, tug } from '@/lib/format';
import { EASE } from '@/lib/motion';

export function Branches() {
  const db = useDB();
  const update = useStore((s) => s.updateBranch);
  const canEdit = useCan('branches.edit');
  const stats = byBranch(db, 7);
  const [edit, setEdit] = useState<Branch | null>(null);
  return (
    <div>
      <PageHeader title="Салбарууд" sub="Гурван салбарын мэдээлэл, үлдэгдэл, долоо хоногийн борлуулалт. Баталгаажсан хаяг л дэлгүүрт харагдана." />
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        {stats.map(({ branch: b, revenue, tickets, units, value }, i) => (
          <Panel key={b.id} title={<span className="flex items-center gap-2"><Store className="h-4 w-4 text-gold-deep" />{b.name}</span>} action={canEdit ? <Button size="sm" variant="quiet" onClick={() => setEdit({ ...b })}>Засах</Button> : undefined}>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.06 }}>
              {b.verified ? <p className="text-sm leading-relaxed">{b.address}</p> : <p className="flex items-start gap-2 text-sm text-warn"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />Хаяг баталгаажаагүй — эзэмшигчээс авна</p>}
              <p className="num mt-1 text-xs text-ink-mute">{phoneFmt(b.phone)}{b.note && ` · ${b.note}`}</p>
              <dl className="mt-5 grid grid-cols-2 gap-px bg-line text-sm">
                <div className="bg-white py-3 pr-3"><dt className="text-xs text-ink-mute">7 хоногийн борлуулалт</dt><dd className="num mt-1 font-semibold">{tug(revenue)}</dd><dd className="text-xs text-ink-mute">{tickets} гүйлгээ</dd></div>
                <div className="bg-white py-3 pl-3"><dt className="text-xs text-ink-mute">Үлдэгдэл</dt><dd className="num mt-1 font-semibold">{units} хос</dd><dd className="num text-xs text-ink-mute">{tug(value)}</dd></div>
              </dl>
              <p className="mt-4 text-xs text-ink-mute">Ажилтан: {db.staff.filter((s) => s.branchId === b.id).map((s) => s.name).join(', ') || '—'}</p>
            </motion.div>
          </Panel>
        ))}
      </div>
      {!canEdit && <p className="mt-4"><Guard p="branches.edit" inline><span /></Guard></p>}
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Салбарын мэдээлэл" size="sm"
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Болих</Button><Button onClick={() => { if (edit && update(edit)) setEdit(null); }}>Хадгалах</Button></>}>
        {edit && (
          <div className="grid gap-4">
            <Input small label="Нэр" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            <Input small label="Товч нэр / байршил" value={edit.shortName} onChange={(e) => setEdit({ ...edit, shortName: e.target.value })} />
            <Textarea label="Хаяг" value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} rows={3} placeholder="Эзэмшигчээс авсан бодит хаяг" />
            <Input small label="Утас" inputMode="numeric" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value.replace(/\D/g, '').slice(0, 8) })} />
            <Toggle checked={edit.verified} onChange={(v) => setEdit({ ...edit, verified: v && edit.address.trim().length > 5 })} label={<span><b className="font-semibold">Хаяг баталгаажсан</b><span className="block text-xs text-ink-mute">Асаавал дэлгүүр, “очиж авах” сонголтод харагдана</span></span>} />
          </div>
        )}
      </Modal>
    </div>
  );
}

export function Staff() {
  const db = useDB();
  const me = useActiveStaff();
  const setStaff = useStore((s) => s.setActiveStaff);
  const admin = db.staff.find((s) => s.role === 'admin');
  const mod = db.staff.find((s) => s.role === 'moderator');
  return (
    <div>
      <PageHeader title="Ажилтан ба эрх" sub="3 админ, 2 модератор. Эрхийн ялгааг шалгахын тулд ажилтан сольж үзнэ үү." />
      <p className="mb-4 flex items-start gap-2 border border-dashed border-gold-deep/50 bg-gold-wash/60 px-4 py-3 text-xs leading-relaxed text-ink-mute"><KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" /><span><b className="text-ink">Демо эрх солигч — жинхэнэ нэвтрэлт биш.</b> Production хувилбарт ажилтан бүр өөрийн нууц үг эсвэл нэг удаагийн кодоор нэвтэрч, эрхийг сервер тал шалгана.</span></p>
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <Panel className="lg:col-span-5" title="Демо ажилтнууд" pad={false}>
          <ul className="divide-y divide-line">
            {db.staff.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span className={cn('flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold', s.role === 'admin' ? 'bg-ink text-gold' : 'bg-gold-soft text-ink')}>{s.initials}</span>
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{s.name}</p><p className="text-xs text-ink-mute">{ROLE_LABEL[s.role]} · {db.branches.find((b) => b.id === s.branchId)?.name}</p></div>
                {s.id === me.id ? <span className="text-xs font-semibold text-ok">Идэвхтэй</span> : <Button size="sm" variant="quiet" onClick={() => setStaff(s.id)}>Сонгох</Button>}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel className="lg:col-span-7" title="Эрхийн хүснэгт" pad={false}>
          <table className="w-full text-sm">
            <thead className="text-xs text-ink-mute"><tr className="border-b border-line"><th className="px-4 py-2.5 text-left font-semibold sm:px-5">Үйлдэл</th><th className="w-24 px-2 py-2.5 font-semibold">Админ</th><th className="w-24 px-2 py-2.5 font-semibold">Модератор</th></tr></thead>
            <tbody>
              {PERMISSION_GROUPS.map((g) => (
                <Fragment key={g.title}>
                  <tr className="bg-ivory/60"><td colSpan={3} className="px-4 py-2 text-xs font-semibold sm:px-5">{g.title}</td></tr>
                  {g.items.map((it) => (
                    <tr key={it.p} className="border-t border-line">
                      <td className="px-4 py-2.5 sm:px-5">{it.label}</td>
                      {[admin, mod].map((s, i) => <td key={i} className="px-2 py-2.5 text-center">{can(s, it.p) ? <Check className="mx-auto h-4 w-4 text-ok" strokeWidth={2.5} /> : <Minus className="mx-auto h-4 w-4 text-ink-faint" />}</td>)}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </div>
  );
}

const KIND_ICON: Record<NotificationKind, JSX.Element> = {
  order: <ShoppingBag className="h-4 w-4" />, stock: <Package className="h-4 w-4" />, payment: <CreditCard className="h-4 w-4" />, product: <Store className="h-4 w-4" />, system: <Bell className="h-4 w-4" />,
};

export function Notifications() {
  const db = useDB();
  const markRead = useStore((s) => s.markRead);
  const markAll = useStore((s) => s.markAllRead);
  const [kind, setKind] = useState<'all' | NotificationKind>('all');
  const list = db.notifications.filter((n) => kind === 'all' || n.kind === kind);
  const unread = db.notifications.filter((n) => !n.read).length;
  return (
    <div>
      <PageHeader title="Мэдэгдэл" sub="Шинэ захиалга, төлбөр, үлдэгдэл цөөрсөн үед энд мэдэгдэнэ. Демо: SMS, Messenger, имэйл илгээхгүй." actions={unread > 0 && <Button size="sm" variant="quiet" icon={<CheckCheck className="h-4 w-4" />} onClick={markAll}>Бүгдийг уншсан</Button>} />
      <Panel pad={false}>
        <Seg value={kind} onChange={setKind} className="px-2" options={[{ v: 'all', label: 'Бүгд', count: unread || undefined }, { v: 'order', label: 'Захиалга' }, { v: 'payment', label: 'Төлбөр' }, { v: 'stock', label: 'Үлдэгдэл' }, { v: 'product', label: 'Бараа' }]} />
        {list.length ? (
          <ul className="divide-y divide-line">
            <AnimatePresence initial={false}>
              {list.slice(0, 60).map((n) => (
                <motion.li key={n.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, ease: EASE }}>
                  <a href={n.link ? `#${n.link}` : undefined} onClick={() => !n.read && markRead(n.id)} className={cn('flex gap-3 px-4 py-3.5 transition-colors hover:bg-ivory/60 sm:px-5', !n.read && 'bg-gold-wash/50')}>
                    <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full', n.kind === 'stock' ? 'bg-warn-wash text-warn' : n.kind === 'payment' ? 'bg-ok-wash text-ok' : 'bg-ivory-deep text-ink')}>{KIND_ICON[n.kind]}</span>
                    <div className="min-w-0 flex-1"><p className="flex items-center gap-2 text-sm font-semibold">{n.title}{!n.read && <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-label="Уншаагүй" />}</p><p className="truncate text-sm text-ink-mute">{n.body}</p></div>
                    <span className="shrink-0 text-xs text-ink-faint">{relativeTime(n.at)}</span>
                  </a>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : <Empty icon={<Bell className="h-8 w-8" />} title="Мэдэгдэл алга" />}
      </Panel>
    </div>
  );
}

export function Settings() {
  const db = useDB();
  const save = useStore((s) => s.updateSettings);
  const reset = useStore((s) => s.resetDemo);
  const canEdit = useCan('settings.edit');
  const [s, setS] = useState<StoreSettings>(() => structuredClone(db.settings));
  const [confirm, setConfirm] = useState(false);
  const dirty = JSON.stringify(s) !== JSON.stringify(db.settings);
  const d = s.delivery;
  const setD = (patch: Partial<StoreSettings['delivery']>) => setS((x) => ({ ...x, delivery: { ...x.delivery, ...patch } }));

  return (
    <div>
      <PageHeader title="Тохиргоо" sub="Зарлалын мөр, хүргэлтийн дүрэм, холбоо барих, төлбөрийн мэдээлэл. Хадгалахад дэлгүүрт шууд тусна."
        actions={canEdit ? <Button size="sm" disabled={!dirty} onClick={() => save((x) => Object.assign(x, structuredClone(s)))} icon={<Check className="h-4 w-4" />}>Хадгалах</Button> : <Guard p="settings.edit"><span /></Guard>} />
      <fieldset disabled={!canEdit} className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <Panel title="Зарлалын мөр" note="Дэлгүүрийн дээд хэсэгт ээлжлэн харагдана">
          <Toggle checked={s.announcement.enabled} onChange={(v) => setS({ ...s, announcement: { ...s.announcement, enabled: v } })} label="Харуулах" />
          <ul className="mt-3 space-y-2">
            {s.announcement.messages.map((m, i) => (
              <li key={i} className="flex gap-2">
                <input value={m} onChange={(e) => setS({ ...s, announcement: { ...s.announcement, messages: s.announcement.messages.map((x, k) => (k === i ? e.target.value : x)) } })} className="field field-sm" aria-label={`Зарлал ${i + 1}`} />
                <button onClick={() => setS({ ...s, announcement: { ...s.announcement, messages: s.announcement.messages.filter((_, k) => k !== i) } })} className="flex h-10 w-10 shrink-0 items-center justify-center border border-line text-ink-mute hover:text-err" aria-label="Устгах"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
          <Button size="sm" variant="ghost" className="mt-2" icon={<Plus className="h-4 w-4" />} onClick={() => setS({ ...s, announcement: { ...s.announcement, messages: [...s.announcement.messages, ''] } })}>Мөр нэмэх</Button>
        </Panel>

        <Panel title="Хүргэлтийн дүрэм" note="Цаг Улаанбаатарын цагаар (Asia/Ulaanbaatar) тооцогдоно">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input small label="Хотын хүргэлтийн төлбөр" inputMode="numeric" suffix="₮" value={String(d.ubFee)} onChange={(e) => setD({ ubFee: Number(e.target.value.replace(/\D/g, '')) })} />
            <Input small label="Өдөрт нь хүргэх хязгаар цаг" inputMode="numeric" suffix=":00" value={String(d.cutoffHour)} onChange={(e) => setD({ cutoffHour: Math.min(23, Number(e.target.value.replace(/\D/g, '')) || 0) })} hint="Энэ цагаас өмнө — өнөөдөр, хойш — маргааш" />
          </div>
          <div className="mt-3 divide-y divide-line border-y border-line">
            <Toggle checked={d.sameDayEnabled} onChange={(v) => setD({ sameDayEnabled: v })} label="Өдөрт нь хүргэх боломжийг харуулах" />
            <Toggle checked={d.pickupEnabled} onChange={(v) => setD({ pickupEnabled: v })} label="Салбараас очиж авах" />
            <Toggle checked={d.provinceEnabled} onChange={(v) => setD({ provinceEnabled: v })} label="Орон нутгийн хүргэлт" />
          </div>
          <div className="mt-4"><Textarea label="Орон нутгийн тайлбар" value={d.provinceNote} onChange={(e) => setD({ provinceNote: e.target.value })} rows={2} /></div>
        </Panel>

        <Panel title="Төлбөрийн мэдээлэл" note="Хэрэглэгчид зөвхөн захиалга баталгаажсаны дараа харагдана">
          <p className="mb-4 flex items-start gap-2 bg-warn-wash px-3 py-2.5 text-xs text-warn"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />Дансны мэдээллийг эзэмшигчээс албан ёсоор авч оруулна. Демод санаатайгаар хоосон үлдээсэн.</p>
          <div className="grid gap-4">
            <Input small label="Банк" value={s.payment.bankName} onChange={(e) => setS({ ...s, payment: { ...s.payment, bankName: e.target.value } })} placeholder="Тохируулаагүй" />
            <Input small label="Данс эзэмшигч" value={s.payment.accountName} onChange={(e) => setS({ ...s, payment: { ...s.payment, accountName: e.target.value } })} placeholder="Тохируулаагүй" />
            <Input small label="Дансны дугаар" inputMode="numeric" value={s.payment.accountNumber} onChange={(e) => setS({ ...s, payment: { ...s.payment, accountNumber: e.target.value.replace(/[^\d ]/g, '') } })} placeholder="Тохируулаагүй" />
          </div>
        </Panel>

        <Panel title="Холбоо барих ба үлдэгдлийн дүрэм">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input small label="Утас" inputMode="numeric" value={s.contact.phone} onChange={(e) => setS({ ...s, contact: { ...s.contact, phone: e.target.value.replace(/\D/g, '').slice(0, 8) } })} />
            <Input small label="Messenger холбоос" value={s.contact.messengerUrl} onChange={(e) => setS({ ...s, contact: { ...s.contact, messengerUrl: e.target.value } })} />
            <div className="sm:col-span-2"><Input small label="Facebook хуудас" value={s.contact.facebookUrl} onChange={(e) => setS({ ...s, contact: { ...s.contact, facebookUrl: e.target.value } })} /></div>
            <Input small label="Цөөн үлдсэн гэх хязгаар" inputMode="numeric" suffix="ш" value={String(s.lowStockThreshold)} onChange={(e) => setS({ ...s, lowStockThreshold: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
            <Input small label="Нийтлэх хэмжээний бүрдэл" inputMode="numeric" suffix="%" value={String(Math.round(s.minSizeCoverage * 100))} onChange={(e) => setS({ ...s, minSizeCoverage: Math.min(100, Number(e.target.value.replace(/\D/g, '')) || 0) / 100 })} hint="Үүнээс доош бол анхааруулна" />
          </div>
        </Panel>
      </fieldset>

      <Panel className="mt-4 border-err/30 lg:mt-6" title="Демо удирдлага">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-sm text-ink-mute">Уулзалтын өмнө демог анхны жишээ өгөгдөлд оруулна: туршилтын захиалга, шинэ бараа, үлдэгдлийн засвар, сагс бүгд устана.</p>
          <Button variant="danger" icon={<RotateCcw className="h-4 w-4" />} onClick={() => setConfirm(true)}>Анхны төлөвт оруулах</Button>
        </div>
      </Panel>
      <Modal open={confirm} onClose={() => setConfirm(false)} size="sm" title="Демог анхны төлөвт оруулах уу?" footer={<><Button variant="ghost" onClick={() => setConfirm(false)} icon={<X className="h-4 w-4" />}>Болих</Button><Button onClick={() => { reset(); setS(structuredClone(useStore.getState().db.settings)); setConfirm(false); }}>Тийм</Button></>}>
        <p className="text-sm text-ink-mute">Энэ хөтөч дээрх бүх демо өөрчлөлт устаж, жишээ өгөгдөл шинээр үүснэ.</p>
      </Modal>
    </div>
  );
}
