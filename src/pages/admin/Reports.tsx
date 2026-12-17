import { useMemo, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { useCan, useDB } from '@/data/store';
import { byBranch, dailySeries, periodKpis, sizeDemand, topProducts } from '@/data/domain/reports';
import { DemoTag, Guard, PageHeader, Panel, Seg, Stat } from '@/components/admin/ui';
import { BarRows, StackedBars, SERIES } from '@/components/admin/Charts';
import { Button } from '@/components/ui/Button';
import { tug } from '@/lib/format';
import { motion } from 'framer-motion';
import { EASE } from '@/lib/motion';

export default function Reports() {
  const db = useDB();
  const can = useCan('reports.view');
  const [days, setDays] = useState<'7' | '14'>('14');
  const n = Number(days);
  const series = useMemo(() => dailySeries(db, n), [db, n]);
  const k = useMemo(() => periodKpis(db, n), [db, n]);
  const top = useMemo(() => topProducts(db, n, 6), [db, n]);
  const sizes = useMemo(() => sizeDemand(db, n), [db, n]);
  const branches = useMemo(() => byBranch(db, n), [db, n]);
  const [copied, setCopied] = useState(false);
  if (!can) return <><PageHeader title="Тайлан" /><Panel><Guard p="reports.view"><span /></Guard><p className="mt-2 text-sm text-ink-mute">Тайланг зөвхөн админ харна.</p></Panel></>;

  const csv = ['Өдөр,Вэб,Дэлгүүр,Вэб захиалга', ...series.map((d) => `${d.label},${d.web},${d.store},${d.orders ?? 0}`)].join('\n');
  const copy = async () => { try { await navigator.clipboard.writeText(csv); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* blocked */ } };
  const maxSize = Math.max(1, ...sizes.map((s) => s.units));
  const webShare = k.total ? Math.round((k.web / k.total) * 100) : 0;

  return (
    <div>
      <PageHeader title={<span className="flex items-center gap-3">Тайлан <DemoTag /></span>} sub="Жишээ өгөгдөл дээр тооцоолсон. Демо явцад өгсөн захиалга, бүртгэсэн борлуулалт шууд нэмэгдэнэ."
        actions={<Button size="sm" variant="quiet" icon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} onClick={copy}>{copied ? 'Хуулсан' : 'CSV хуулах'}</Button>} />
      <Seg value={days} onChange={setDays} className="mb-5" options={[{ v: '7', label: 'Сүүлийн 7 хоног' }, { v: '14', label: 'Сүүлийн 14 хоног' }]} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label="Нийт борлуулалт" value={<span className="text-[1.5rem] sm:text-[1.9rem]">{tug(k.total)}</span>} hint={`Вэб ${webShare}% · Дэлгүүр ${100 - webShare}%`} />
        <Stat label="Вэб захиалга" value={k.orders} hint={`${k.cancelled} цуцлагдсан`} />
        <Stat label="Дундаж захиалга (вэб)" value={<span className="text-[1.5rem] sm:text-[1.9rem]">{tug(k.avgOrder)}</span>} />
        <Stat label="Зарагдсан хос" value={k.units} hint={`${k.tickets} гүйлгээ`} />
      </div>
      <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-12 lg:gap-6">
        <Panel className="lg:col-span-8" title="Өдөр тутмын борлуулалт" note="Вэб: цуцлагдаагүй захиалгын барааны дүн (захиалга өгсөн өдрөөр). Дэлгүүр: бүртгэсэн борлуулалт.">
          <StackedBars data={series} height={220} caption={`Сүүлийн ${n} хоногийн өдөр тутмын борлуулалт`} />
        </Panel>
        <Panel className="lg:col-span-4" title="Их зарагдсан загвар" note="Хосоор">
          {top.length ? <BarRows rows={top.map((t) => ({ label: t.name, value: t.units, sub: tug(t.revenue) }))} format={(v) => `${v} хос`} /> : <p className="text-sm text-ink-mute">Мэдээлэл алга.</p>}
        </Panel>
        <Panel className="lg:col-span-7" title="Хэмжээний эрэлт" note="Аль хэмжээ их зарагдаж байна — дараагийн татан авалтын тоог төлөвлөхөд">
          {sizes.length ? (
            <div>
              <div className="flex h-40 items-end gap-1.5" role="img" aria-label="Хэмжээ тус бүрээр зарагдсан хос">
                {sizes.map((s, i) => (
                  <div key={s.size} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`Хэмжээ ${s.size}: ${s.units} хос`}>
                    <span className="num text-[10px] text-ink-mute">{s.units}</span>
                    <motion.div className="w-full rounded-t-[4px]" style={{ background: SERIES.store }} initial={{ height: 0 }} animate={{ height: `${(s.units / maxSize) * 100}%` }} transition={{ duration: 0.7, delay: i * 0.03, ease: EASE }} />
                  </div>
                ))}
              </div>
              <div className="mt-1.5 flex gap-1.5">{sizes.map((s) => <span key={s.size} className="num flex-1 text-center text-[10px] font-semibold">{s.size}</span>)}</div>
            </div>
          ) : <p className="text-sm text-ink-mute">Мэдээлэл алга.</p>}
        </Panel>
        <Panel className="lg:col-span-5" title="Салбараар" note="Дэлгүүрийн борлуулалт ба одоогийн үлдэгдэл">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-ink-mute"><tr><th className="pb-2 font-semibold">Салбар</th><th className="pb-2 text-right font-semibold">Борлуулалт</th><th className="pb-2 text-right font-semibold">Үлдэгдэл</th></tr></thead>
            <tbody className="divide-y divide-line border-t border-line">
              {branches.map((b) => (
                <tr key={b.branch.id}><td className="py-3"><p className="font-medium">{b.branch.name}</p><p className="text-xs text-ink-mute">{b.tickets} гүйлгээ</p></td><td className="num py-3 text-right font-semibold">{tug(b.revenue)}</td><td className="num py-3 text-right"><p>{b.units} хос</p><p className="text-xs text-ink-mute">{tug(b.value)}</p></td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </div>
  );
}
