import { useEffect, useState } from 'react';
import { Clock, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '@/data/store';
import { deliveryQuote } from '@/data/domain/orders';
import { cn, phoneFmt, tug, ubTime } from '@/lib/format';

/** Re-renders every 30 s so the same-day promise flips at the cut-off without a refresh. */
export function useNow(interval = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), interval); return () => clearInterval(id); }, [interval]);
  return now;
}

export function DeliveryNow({ className, compact }: { className?: string; compact?: boolean }) {
  const s = useStore((x) => x.db.settings);
  const now = useNow();
  const q = deliveryQuote(s, 'delivery', now);
  const cutoff = `${String(s.delivery.cutoffHour).padStart(2, '0')}:00`;
  return (
    <div className={cn('flex items-start gap-3', className)}>
      <span className="relative mt-1 flex h-2.5 w-2.5 shrink-0">
        {q.sameDay && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok/40" />}
        <span className={cn('relative inline-flex h-2.5 w-2.5 rounded-full', q.sameDay ? 'bg-ok' : 'bg-gold')} />
      </span>
      <div className="text-sm leading-snug">
        <p className="font-semibold">{q.promise}<span className="font-normal text-ink-mute"> · Улаанбаатар {ubTime(now)}</span></p>
        {!compact && <p className="mt-0.5 text-ink-mute">{q.sameDay ? `${cutoff} хүртэл баталгаажсан захиалгыг өдөрт нь хүргэх боломжтой.` : `${cutoff}-аас хойших захиалга ихэвчлэн маргааш хүргэгдэнэ.`} Хүргэлтийн цагийг ажилтан утсаар баталгаажуулна. Хотын хүргэлт {tug(s.delivery.ubFee)}.</p>}
      </div>
    </div>
  );
}

export const ORDER_STEPS = [
  { t: 'Үнэгүй хүсэлт илгээнэ', d: 'Гутал, өнгө, хэмжээгээ сонгоод хүсэлт илгээнэ. Энэ үед төлбөр төлөхгүй.' },
  { t: 'Ажилтан үлдэгдэл шалгана', d: '3 салбарын үлдэгдлийг шалгаад баталгаажуулна, эсвэл өөр хэмжээ, салбар санал болгоно.' },
  { t: 'Баталгаажсаны дараа төлнө', d: 'Дансаар эсвэл бэлнээр төлөх мэдээллийг ажилтан өгнө.' },
  { t: 'Хүлээн авна', d: 'Салбараас очиж авна, эсвэл гэрээт хүргэлтээр хүргүүлнэ.' },
]

export function ContactLinks({ dark, className }: { dark?: boolean; className?: string }) {
  const c = useStore((x) => x.db.settings.contact);
  return (
    <div className={cn('flex flex-wrap gap-x-6 gap-y-3 text-sm', className)}>
      <a href={`tel:+976${c.phone}`} className={cn('inline-flex items-center gap-2 font-semibold', dark ? 'text-ivory' : 'text-ink')}>
        <Phone className="h-4 w-4 text-gold" /> <span className="num">{phoneFmt(c.phone)}</span>
      </a>
      <a href={c.messengerUrl} target="_blank" rel="noreferrer" className={cn('inline-flex items-center gap-2 link-u', dark ? 'text-ivory/80' : 'text-ink')}>
        <MessageCircle className="h-4 w-4 text-gold" /> Messenger
      </a>
    </div>
  );
}

export function TimeNote({ className }: { className?: string }) {
  const now = useNow();
  return <span className={cn('inline-flex items-center gap-1.5', className)}><Clock className="h-3.5 w-3.5" /> Улаанбаатарын цагаар {ubTime(now)}</span>;
}
