import { Modal } from '@/components/ui/Overlay';
import { cn } from '@/lib/format';

/** EU (Paris point) size from foot length: EU = 1.5 × (foot cm + 1.5). Inverted for the table. */
const footCm = (eu: number) => (eu / 1.5 - 1.5).toFixed(1);

export function SizeGuide({ open, onClose, sizes, highlight }: { open: boolean; onClose: () => void; sizes: number[]; highlight?: number | null }) {
  return (
    <Modal open={open} onClose={onClose} title="Хэмжээний хүснэгт" description="Ерөнхий жишиг. Загвар, үйлдвэрлэгчээс хамаарч бага зэрэг зөрж болно." size="md">
      <div className="grid gap-8 sm:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="text-sm font-semibold">Хөлөө хэрхэн хэмжих вэ</p>
          <ol className="mt-3 space-y-3 text-sm leading-relaxed text-ink-mute">
            <li><b className="font-semibold text-ink">1.</b> Цаасан дээр хана налан зогсоод өсгийгөө хананд тулгана.</li>
            <li><b className="font-semibold text-ink">2.</b> Хамгийн урт хурууны үзүүрийг тэмдэглээд хананаас хүртэлх зайг см-ээр хэмжинэ.</li>
            <li><b className="font-semibold text-ink">3.</b> Хоёр хөлөө хэмжээд томыг нь авна. Оройн цагаар хэмжих нь илүү оновчтой.</li>
          </ol>
          <p className="mt-5 border-l-2 border-gold pl-3 text-sm text-ink-mute">Хоёр хэмжээний дунд байвал өвлийн гутлыг томыг нь сонгохыг зөвлөдөг — зузаан оймс өмсөнө. Эргэлзвэл ажилтнаас асуугаарай.</p>
        </div>
        <div className="overflow-hidden border border-line">
          <table className="w-full text-sm">
            <thead className="bg-ivory text-left text-xs text-ink-mute">
              <tr><th className="px-4 py-2.5 font-semibold">EU хэмжээ</th><th className="px-4 py-2.5 text-right font-semibold">Хөлийн урт</th></tr>
            </thead>
            <tbody>
              {sizes.map((s) => (
                <tr key={s} className={cn('border-t border-line', highlight === s && 'bg-gold-wash font-semibold')}>
                  <td className="num px-4 py-2">{s}</td>
                  <td className="num px-4 py-2 text-right">≈ {footCm(s)} см</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}
