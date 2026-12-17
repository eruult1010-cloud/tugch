import { Facebook, MessageCircle, Phone, MapPin, LayoutDashboard } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { useStore } from '@/data/store';
import { href } from '@/lib/router';
import { phoneFmt } from '@/lib/format';

export function Footer() {
  const contact = useStore((s) => s.db.settings.contact);
  const b1 = useStore((s) => s.db.branches[0]);
  const col = 'space-y-2.5 text-sm text-ivory/70';
  const h = 'mb-4 text-xs font-semibold text-ivory';
  return (
    <footer className="bg-ink text-ivory">
      <div className="shell grid gap-12 pb-10 pt-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:gap-10 lg:pt-20">
        <div className="max-w-sm">
          <Logo tone="ivory" />
          <p className="mt-6 text-sm leading-relaxed text-ivory/65">
            Улаанбаатарт гурван салбартай, 100 гаруй загварын гутал санал болгодог гутлын дэлгүүр. Эмэгтэй, эрэгтэй, хүүхэд, спорт, улирлын гутал — нэг дороос.
          </p>
        </div>
        <div>
          <p className={h}>Дэлгүүр</p>
          <ul className={col}>
            <li><a className="link-u" href={href({ name: 'shop', collection: 'new' })}>Шинээр ирсэн</a></li>
            <li><a className="link-u" href={href({ name: 'shop', collection: 'women' })}>Эмэгтэй</a></li>
            <li><a className="link-u" href={href({ name: 'shop', collection: 'men' })}>Эрэгтэй</a></li>
            <li><a className="link-u" href={href({ name: 'shop', collection: 'kids' })}>Хүүхэд</a></li>
            <li><a className="link-u" href={href({ name: 'shop', collection: 'sport' })}>Спорт</a></li>
            <li><a className="link-u" href={href({ name: 'shop', collection: 'seasonal' })}>Өвлийн цуглуулга</a></li>
          </ul>
        </div>
        <div>
          <p className={h}>Үйлчилгээ</p>
          <ul className={col}>
            <li><a className="link-u" href={href({ name: 'help', section: 'order' })}>Захиалга хэрхэн баталгаажих вэ</a></li>
            <li><a className="link-u" href={href({ name: 'help', section: 'delivery' })}>Хүргэлтийн нөхцөл</a></li>
            <li><a className="link-u" href={href({ name: 'help', section: 'exchange' })}>Хэмжээ солих</a></li>
            <li><a className="link-u" href={href({ name: 'help', section: 'payment' })}>Төлбөрийн хэлбэр</a></li>
            <li><a className="link-u" href={href({ name: 'track' })}>Захиалга шалгах</a></li>
            <li><a className="link-u" href={href({ name: 'stores' })}>Салбарууд</a></li>
          </ul>
        </div>
        <div>
          <p className={h}>Холбоо барих</p>
          <ul className={col}>
            <li><a href={`tel:+976${contact.phone}`} className="inline-flex items-center gap-2.5 text-base font-semibold text-ivory"><Phone className="h-4 w-4 text-gold" />{phoneFmt(contact.phone)}</a></li>
            <li><a href={contact.messengerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2.5 link-u"><MessageCircle className="h-4 w-4 text-gold" />Messenger-ээр бичих</a></li>
            <li><a href={contact.facebookUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2.5 link-u"><Facebook className="h-4 w-4 text-gold" />Facebook хуудас</a></li>
            <li className="flex gap-2.5 pt-1"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span>{b1?.address}</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line-dark">
        <div className="shell flex flex-col gap-3 py-6 text-xs text-ivory/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 ТУГЧ гутлын дэлгүүр · Stage A үзүүлэн — жишээ бараа, туршилтын өгөгдөл</p>
          <a href={href({ name: 'admin', page: 'overview' })} className="inline-flex items-center gap-2 text-ivory/60 transition-colors hover:text-gold">
            <LayoutDashboard className="h-3.5 w-3.5" /> Ажилтны самбар (демо)
          </a>
        </div>
      </div>
    </footer>
  );
}
