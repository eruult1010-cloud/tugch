import { useEffect } from 'react';
import { Clock, Facebook, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '@/data/store';
import { MaskedLines, Reveal } from '@/components/store/Editorial';
import { DeliveryNow, ORDER_STEPS } from '@/components/store/Trust';
import { Accordion } from '@/components/ui/Form';
import { href, type HelpSection } from '@/lib/router';
import { cn, phoneFmt, tug } from '@/lib/format';

export function Stores() {
  const branches = useStore((s) => s.db.branches);
  const c = useStore((s) => s.db.settings.contact);
  return (
    <div className="pb-28">
      <section className="shell pt-10 lg:pt-14">
        <MaskedLines as="h1" inView={false} lines={['Салбарууд']} className="display text-[3rem] sm:text-[4.4rem]" />
        <p className="mt-4 max-w-2xl text-md text-ink-mute">ТУГЧ гутлын их дэлгүүр Улаанбаатарт гурван салбартай. Онлайн болон дэлгүүрийн үнэ ижил, гурван салбарын үлдэгдэл нэг каталогт харагдана.</p>
      </section>
      <section className="shell mt-12"><div className="grid gap-px bg-line lg:grid-cols-3">
        {branches.map((b, i) => (
          <Reveal key={b.id} delay={i * 0.08} className="flex flex-col bg-ivory py-8 lg:px-8 lg:first:pl-0 lg:last:pr-0">
            <span className="num font-display text-[3.5rem] leading-none text-ink/20">0{i + 1}</span>
            <h2 className="mt-5 text-xl font-semibold">{b.name}</h2>
            {b.verified ? (
              <>
                <p className="mt-3 flex gap-2.5 text-md leading-relaxed"><MapPin className="mt-1 h-4 w-4 shrink-0 text-gold-deep" />{b.address}</p>
                <p className="mt-2 text-xs text-ink-faint">Эх сурвалж: албан ёсны Facebook хуудас</p>
                <a className="mt-5 inline-flex w-fit text-sm font-semibold link-u-on" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Гандангийн хойд автобусны буудал, Улаанбаатар')}`}>Газрын зураг дээр харах</a>
              </>
            ) : (
              <p className="mt-3 text-md text-ink-mute">Хаягийг эзэмшигч баталгаажуулсны дараа нэмнэ. Одоогоор утсаар лавлана уу.</p>
            )}
            <div className="mt-auto space-y-2 pt-8 text-sm">
              <a href={`tel:+976${b.phone}`} className="flex items-center gap-2.5 font-semibold"><Phone className="h-4 w-4 text-gold-deep" /><span className="num">{phoneFmt(b.phone)}</span></a>
              <p className="flex items-center gap-2.5 text-ink-mute"><Clock className="h-4 w-4" />Ажлын цагийг утсаар лавлана уу</p>
            </div>
          </Reveal>
        ))}
      </div></section>
      <section className="mt-20 bg-ink py-16 text-ivory lg:py-24">
        <div className="shell grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-sm text-gold">ТУГЧ-ийн тухай</p>
            <MaskedLines lines={['Өөрт тохирох гутлаа', 'нэг дороос.']} className="display mt-3 text-[2.6rem] text-ivory sm:text-[3.6rem]" />
          </div>
          <Reveal delay={0.1} className="space-y-4 text-md leading-relaxed text-ivory/70 lg:col-span-5">
            <p>Эмэгтэй, эрэгтэй, хүүхэд, спорт болон улирлын 100 гаруй загварын гутлыг гурван салбартаа санал болгодог. Шинэ бараа өдөр бүр ирдэг бөгөөд хэмжээ сайн бүрдсэн загваруудаа онлайнаар нийтэлнэ.</p>
            <p>Онлайн захиалга бүрийг ажилтан өөрөө шалгаж, утсаар баталгаажуулдаг — хувийн үйлчилгээ хэвээрээ.</p>
            <div className="flex flex-wrap gap-x-6 gap-y-3 pt-3 text-sm">
              <a href={c.facebookUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-ivory link-u"><Facebook className="h-4 w-4 text-gold" />Facebook хуудас</a>
              <a href={c.messengerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-ivory link-u"><MessageCircle className="h-4 w-4 text-gold" />Messenger</a>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

const SECTIONS: { id: HelpSection; label: string }[] = [
  { id: 'order', label: 'Захиалга' },
  { id: 'delivery', label: 'Хүргэлт' },
  { id: 'exchange', label: 'Хэмжээ солих' },
  { id: 'payment', label: 'Төлбөр' },
  { id: 'contact', label: 'Холбоо барих' },
];

export function Help({ section }: { section?: HelpSection }) {
  const s = useStore((x) => x.db.settings);
  useEffect(() => { if (section) setTimeout(() => document.getElementById(`help-${section}`)?.scrollIntoView({ behavior: 'smooth' }), 120); }, [section]);
  const block = 'scroll-mt-28 border-t border-line pt-10 pb-14';
  const h = 'display text-[2rem] sm:text-[2.4rem]';
  return (
    <div className="shell pb-24 pt-10 lg:pt-14">
      <MaskedLines as="h1" inView={false} lines={['Тусламж']} className="display text-[3rem] sm:text-[4.4rem]" />
      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <nav className="lg:col-span-3" aria-label="Тусламжийн хэсгүүд">
          <ul className="hscroll -mx-5 gap-2 px-5 sm:-mx-8 sm:px-8 lg:sticky lg:top-28 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:px-0">
            {SECTIONS.map((x) => (
              <li key={x.id} className="shrink-0">
                <a href={href({ name: 'help', section: x.id })} className={cn('block border px-4 py-2 text-sm lg:border-0 lg:border-l-2 lg:py-2.5', section === x.id ? 'border-ink font-semibold lg:border-ink' : 'border-line text-ink-mute hover:text-ink lg:border-transparent')}>{x.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="max-w-3xl lg:col-span-9">
          <section id="help-order" className={cn(block, 'border-t-0 pt-0')}>
            <h2 className={h}>Захиалга хэрхэн баталгаажих вэ</h2>
            <ol className="mt-6 space-y-5">
              {ORDER_STEPS.map((st, i) => (
                <li key={st.t} className="grid grid-cols-[2.5rem_1fr] gap-3">
                  <span className="num font-display text-3xl leading-none text-gold">{i + 1}</span>
                  <div><p className="font-semibold">{st.t}</p><p className="mt-1 text-ink-mute">{st.d}</p></div>
                </li>
              ))}
            </ol>
            <p className="mt-8 flex gap-3 bg-white p-5 text-sm leading-relaxed shadow-hair"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-deep" /><span>Захиалга илгээх үед төлбөр шаардахгүй. Ажилтан тантай холбогдохдоо захиалгын дугаарыг хэлэх бөгөөд та <a href={href({ name: 'track' })} className="font-semibold link-u-on">Захиалга шалгах</a> хэсгээс явцаа харах боломжтой.</span></p>
            <div className="mt-8">
              <Accordion items={[
                { id: 'q1', title: 'Захиалга өгснөөс хойш хэр удаан хугацаанд холбогдох вэ?', body: 'Ажилтан ажлын цагаар үлдэгдлийг шалгаад холбогдоно. Тодорхой хугацааны амлалтыг эзэмшигч баталгаажуулсны дараа энд нэмнэ.' },
                { id: 'q2', title: 'Сонгосон хэмжээ дууссан бол яах вэ?', body: 'Ажилтан тантай холбогдож өөр хэмжээ, өнгө эсвэл өөр салбарын үлдэгдлийг санал болгоно. Тохирохгүй бол захиалга цуцлагдаж, төлбөр төлөгдөөгүй тул ямар нэг зардал гарахгүй.' },
                { id: 'q3', title: 'Онлайн болон дэлгүүрийн үнэ ижил үү?', body: 'Тийм. Онлайн болон салбарын үнэ адил.' },
              ]} />
            </div>
          </section>
          <section id="help-delivery" className={block}>
            <h2 className={h}>Хүргэлт</h2>
            <DeliveryNow className="mt-6" />
            <table className="mt-8 w-full text-sm">
              <tbody className="divide-y divide-line border-y border-line">
                <tr><td className="py-3.5 pr-4">Улаанбаатар хот</td><td className="num py-3.5 text-right font-semibold">{tug(s.delivery.ubFee)}</td></tr>
                <tr><td className="py-3.5 pr-4">Салбараас очиж авах</td><td className="py-3.5 text-right font-semibold">Үнэгүй</td></tr>
                <tr><td className="py-3.5 pr-4">Орон нутаг</td><td className="py-3.5 text-right font-semibold">Ажилтан тодруулна</td></tr>
              </tbody>
            </table>
            <ul className="mt-6 space-y-2 text-ink-mute">
              <li>· Хүргэлтийг гэрээт хүргэлтийн компани гүйцэтгэнэ.</li>
              <li>· {s.delivery.cutoffHour}:00 цагаас өмнө баталгаажсан захиалгыг өдөрт нь хүргэх боломжтой. Хойш нь ихэвчлэн дараагийн өдөр хүргэгдэнэ.</li>
              <li>· Хүргэлтийн яг цагийг ажилтан утсаар баталгаажуулна.</li>
            </ul>
          </section>
          <section id="help-exchange" className={block}>
            <h2 className={h}>Хэмжээ солих</h2>
            <p className="mt-6 text-md leading-relaxed text-ink-mute">Хэмжээ таарахгүй бол солиулах боломжтой. Солих хугацаа, барааны байдал зэрэг нөхцөлийг одоогоор ажилтнаас утсаар эсвэл Messenger-ээр лавлана уу.</p>
            <p className="mt-4 border-l-2 border-gold pl-4 text-sm text-ink-mute">Буцаалт, мөнгө буцаах нөхцөлийг эзэмшигч баталгаажуулаагүй тул энд оруулаагүй.</p>
          </section>
          <section id="help-payment" className={block}>
            <h2 className={h}>Төлбөр</h2>
            <p className="mt-6 text-md leading-relaxed text-ink-mute">Дансаар шилжүүлэх эсвэл бэлнээр төлнө. Төлбөрийн мэдээллийг ажилтан захиалгыг баталгаажуулсны дараа өгнө — гүйлгээний утгад захиалгын дугаараа бичээрэй.</p>
          </section>
          <section id="help-contact" className={block}>
            <h2 className={h}>Холбоо барих</h2>
            <div className="mt-6 space-y-3 text-md">
              <a href={`tel:+976${s.contact.phone}`} className="flex items-center gap-3 font-semibold"><Phone className="h-4 w-4 text-gold-deep" /><span className="num">{phoneFmt(s.contact.phone)}</span></a>
              <a href={s.contact.messengerUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3"><MessageCircle className="h-4 w-4 text-gold-deep" />Messenger-ээр бичих</a>
              <a href={s.contact.facebookUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3"><Facebook className="h-4 w-4 text-gold-deep" />facebook.com/tugchgutliindelguur1</a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
