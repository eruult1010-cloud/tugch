/**
 * SAMPLE CATALOGUE — temporary demo products, not verified TUGCH inventory.
 * Names, prices and descriptions illustrate the experience; the client's real
 * catalogue replaces this file (or the backend import) in production.
 */
import type { Product, ProductColor } from '../types';

type Seed = Omit<Product, 'slug' | 'createdAt' | 'updatedAt' | 'sample' | 'status' | 'colors'> & {
  slug: string;
  ageDays: number;
  status?: Product['status'];
  colors: Array<Omit<ProductColor, 'images'> & { images?: string[] }>;
};

const W = [35, 36, 37, 38, 39, 40];
const M = [39, 40, 41, 42, 43, 44, 45];
const K = [26, 27, 28, 29, 30, 31, 32, 33, 34];

const seeds: Seed[] = [
  // ── Stage A.2 — models shown in TUGCH's own photos (supplied crops). Names describe what
  //    the photo shows; code, price, sizes and stock are DEMO values, not real store data.
  {
    id: 'p01', slug: 'black-patent-heels', code: 'DEMO-01', name: 'Хар лакан өсгийт туфль', audience: 'women', collections: ['women'], type: 'heels', price: 159000,
    description: 'Гялгар лакан гадаргуутай, шовх хамартай, нарийн өндөр өсгийт туфль. Үнэ, хэмжээ, үлдэгдэл — демо жишээ.',
    features: ['Лакан гялгар гадаргуу', 'Шовх хамар', 'Нарийн өндөр өсгий'],
    colors: [{ id: 'black', name: 'Хар', hex: '#121212', family: 'black', images: ['p01-black-1'] }],
    sizes: [35, 36, 37, 38, 39, 40], isNew: false, featured: true, ageDays: 6,
  },
  {
    id: 'p02', slug: 'bow-heels', code: 'DEMO-02', name: 'Гялалзсан туузтай өсгийт туфль', audience: 'women', collections: ['women'], type: 'heels', price: 169000,
    description: 'Хамартаа гялалзсан туузан чимэглэлтэй, зөөлөн гадаргуутай гоёлын туфль. Бордо, хар хоёр өнгөөр. Үнэ, хэмжээ, үлдэгдэл — демо жишээ.',
    features: ['Гялалзсан туузан чимэглэл', 'Шовх хамар', 'Нарийн өсгий'],
    colors: [
      { id: 'burgundy', name: 'Бордо', hex: '#7A1F2B', family: 'red', images: ['p02-burgundy-1'] },
      { id: 'black', name: 'Хар', hex: '#151515', family: 'black', images: ['p02-black-1'] },
    ],
    sizes: [35, 36, 37, 38, 39, 40], isNew: true, featured: true, ageDays: 1,
  },
  {
    id: 'p03', slug: 'puffer-winter-boot', code: 'DEMO-03', name: 'Дулаан өвлийн ботинк', audience: 'women', collections: ['women', 'seasonal'], type: 'winter-boots', price: 189000,
    description: 'Хийлдэг загварын дулаан гадартай, татуургатай түрийтэй, зузаан ултай өвлийн ботинк. Үнэ, хэмжээ, үлдэгдэл — демо жишээ.',
    features: ['Хийлдэг загварын гадар', 'Татуургатай түрий', 'Зузаан ул'],
    colors: [{ id: 'black', name: 'Хар', hex: '#1A1A1A', family: 'black', images: ['p03-black-1'] }],
    sizes: [36, 37, 38, 39, 40, 41], isNew: true, featured: true, ageDays: 2,
  },
  {
    id: 'p04', slug: 'court-sneaker', code: 'DEMO-04', name: 'Сагсан бөмбөгийн пүүз', audience: 'unisex', collections: ['sport', 'men'], type: 'sport', price: 229000,
    description: 'Намхан түрийтэй, өнгөлөг сагсан бөмбөгийн пүүз. Улаан, цайвар ногоон, нил ягаан гурван өнгөөр. Үнэ, хэмжээ, үлдэгдэл — демо жишээ.',
    features: ['Намхан түрий', 'Өнгөлөг хээтэй гадар', 'Заалны ул'],
    colors: [
      { id: 'red', name: 'Улаан', hex: '#D7261E', family: 'red', images: ['p04-red-1'] },
      { id: 'mint', name: 'Цайвар ногоон', hex: '#8FD3C2', family: 'green', images: ['p04-mint-1'] },
      { id: 'purple', name: 'Нил ягаан', hex: '#5B3FC4', family: 'blue', images: ['p04-purple-1'] },
    ],
    sizes: [39, 40, 41, 42, 43, 44, 45], isNew: true, featured: false, ageDays: 0,
  },
  {
    id: 'p05', slug: 'black-sport-sneaker', code: 'DEMO-05', name: 'Хар спорт пүүз', audience: 'unisex', collections: ['sport', 'men'], type: 'sport', price: 199000,
    description: 'Тор гадаргуутай, цагаан ултай хар спорт пүүз. Үнэ, хэмжээ, үлдэгдэл — демо жишээ.',
    features: ['Тор гадаргуу', 'Цагаан ул'],
    colors: [{ id: 'black', name: 'Хар', hex: '#161616', family: 'black', images: ['p05-black-1'] }],
    sizes: [38, 39, 40, 41, 42, 43, 44], isNew: false, featured: false, ageDays: 9,
  },
  {
    id: 'p06', slug: 'brown-high-top', code: 'DEMO-06', name: 'Хүрэн өндөр түрийтэй пүүз', audience: 'unisex', collections: ['sport', 'men'], type: 'sneakers', price: 249000,
    description: 'Өндөр түрийтэй, хүрэн өнгийн, цайвар ултай пүүз. Үнэ, хэмжээ, үлдэгдэл — демо жишээ.',
    features: ['Өндөр түрий', 'Цайвар зузаан ул'],
    colors: [{ id: 'brown', name: 'Хүрэн', hex: '#7A4A2A', family: 'brown', images: ['p06-brown-1'] }],
    sizes: [39, 40, 41, 42, 43, 44, 45], isNew: false, featured: false, ageDays: 12,
  },
  // ── Women
  {
    id: 'w01', slug: 'gold-buckle-pumps', code: 'TG-W101', name: 'Алтлаг тэмдэгтэй туфль', audience: 'women', collections: ['women'], type: 'heels', price: 139000,
    description: 'Шовх хамартай, 8 см нарийн өсгийтэй гоёлын туфль. Хамрын алтлаг тэмдэг нь энгийн хувцасыг ч баярын өнгө төрхтэй болгоно.',
    features: ['Өсгийн өндөр: 8 см', 'Дотор ул: зөөлөвчтэй', 'Албан ёсны болон баярын хувцаслалтад'],
    colors: [{ id: 'nude', name: 'Шаргал бор', hex: '#D7B595', family: 'beige' }, { id: 'black', name: 'Хар', hex: '#1B1B1B', family: 'black' }],
    sizes: W, isNew: true, featured: true, ageDays: 1,
  },
  {
    id: 'w02', slug: 'crystal-heel-boots', code: 'TG-W204', name: 'Чулуун чимэглэлтэй өсгийт ботинк', audience: 'women', collections: ['women', 'seasonal'], type: 'ankle-boots', price: 229000,
    description: 'Жижиг чулуун чимэглэл бүхий нарийн өсгийт ботинк. Оройн арга хэмжээ, баярын үдэшлэгт гоё харагдана.',
    features: ['Өсгийн өндөр: 9 см', 'Хажуугийн цахилгаан', 'Дотор доторлогоотой'],
    colors: [{ id: 'black', name: 'Хар', hex: '#151515', family: 'black' }],
    sizes: [35, 36, 37, 38, 39], isNew: true, featured: true, ageDays: 2,
  },
  {
    id: 'w03', slug: 'slouch-heel-boots', code: 'TG-W212', name: 'Нугалаастай урт түрийтэй гутал', audience: 'women', collections: ['women', 'seasonal'], type: 'boots', price: 259000,
    description: 'Зөөлөн нугалаастай урт түрий, тогтвортой өсгий. Юбка, өмд аль алинтай нь зохицоно.',
    features: ['Өсгийн өндөр: 7 см', 'Түрийн өндөр: 38 см', 'Дулаан доторлогоо'],
    colors: [{ id: 'black', name: 'Хар', hex: '#191919', family: 'black' }, { id: 'brown', name: 'Хүрэн', hex: '#5A3A26', family: 'brown' }],
    sizes: W, isNew: false, featured: false, ageDays: 16,
  },
  {
    id: 'w04', slug: 'leather-chelsea-women', code: 'TG-W230', name: 'Арьсан челси ботинк', audience: 'women', collections: ['women'], type: 'ankle-boots', price: 189000,
    description: 'Хоёр талдаа уян оёдолтой, өмсөж тайлахад хялбар челси ботинк. Өдөр тутам, ажилд тохиромжтой.',
    features: ['Өсгийн өндөр: 3.5 см', 'Гулсалтаас хамгаалсан ул', 'Уян хажуу оёдол'],
    colors: [{ id: 'black', name: 'Хар', hex: '#1A1A1A', family: 'black' }, { id: 'tan', name: 'Шар хүрэн', hex: '#9A6B43', family: 'brown' }],
    sizes: W, isNew: false, featured: true, ageDays: 9,
  },
  {
    id: 'w05', slug: 'soft-loafer', code: 'TG-W118', name: 'Зөөлөн арьсан лофер', audience: 'women', collections: ['women'], type: 'loafers', price: 149000,
    description: 'Хөнгөн, хавтгай ултай лофер. Өдөржин явахад хөл ядраахгүй.',
    features: ['Ул: хөнгөн резин', 'Дотор ул: арьсан', 'Өдөр тутамд'],
    colors: [{ id: 'black', name: 'Хар', hex: '#1C1C1C', family: 'black' }, { id: 'cream', name: 'Цөцгий', hex: '#E9DFCB', family: 'beige' }],
    sizes: W, isNew: false, featured: false, ageDays: 21,
  },
  {
    id: 'w06', slug: 'white-leather-sneaker', code: 'TG-W310', name: 'Цагаан арьсан пүүз', audience: 'women', collections: ['women'], type: 'sneakers', price: 159000,
    description: 'Ямар ч хувцастай зохицох цэвэр цагаан пүүз. Зузаавтар ул нь өндрийг бага зэрэг нэмнэ.',
    features: ['Ул: 4 см', 'Арчихад амархан гадаргуу', 'Зөөлөн дотор ул'],
    colors: [{ id: 'white', name: 'Цагаан', hex: '#F4F2EE', family: 'white' }],
    sizes: W, isNew: true, featured: false, ageDays: 3,
  },
  {
    id: 'w07', slug: 'classic-black-pumps', code: 'TG-W102', name: 'Сонгодог хар туфль', audience: 'women', collections: ['women'], type: 'heels', price: 119000,
    description: 'Шүүгээнд заавал байх ёстой сонгодог хар туфль. Ажил, ёслол, үдэшлэг — бүгдэд нь.',
    features: ['Өсгийн өндөр: 7 см', 'Шовх хамар', 'Зөөлөвчтэй өсгийн хэсэг'],
    colors: [{ id: 'black', name: 'Хар', hex: '#121212', family: 'black' }],
    sizes: W, isNew: false, featured: false, ageDays: 30,
  },
  {
    id: 'w08', slug: 'tall-winter-boots', code: 'TG-W405', name: 'Урт түрийтэй өвлийн гутал', audience: 'women', collections: ['women', 'seasonal'], type: 'winter-boots', price: 289000,
    description: 'Өвлийн хүйтэнд зориулсан, дотроо дулаан доторлогоотой урт түрийтэй гутал. Мөстэй замд тогтвортой ул.',
    features: ['Дулаан доторлогоо', 'Гулсалтаас хамгаалсан ул', 'Түрийн цахилгаан'],
    colors: [{ id: 'black', name: 'Хар', hex: '#161616', family: 'black' }],
    sizes: W, isNew: true, featured: false, ageDays: 4,
  },
  {
    id: 'w09', slug: 'sheepskin-boots', code: 'TG-W420', name: 'Нэхий доторлогоотой дупль', audience: 'women', collections: ['women', 'seasonal'], type: 'winter-boots', price: 219000,
    description: 'Шинэ жилийн өмнөх хамгийн эрэлттэй загвар. Нэхий доторлогоо, зөөлөн гадар, хөнгөн ул.',
    features: ['Нэхий доторлогоо', 'Хөнгөн ул', 'Өдөр тутмын өвлийн гутал'],
    colors: [{ id: 'chestnut', name: 'Элсэн шаргал', hex: '#B98A5A', family: 'beige' }, { id: 'grey', name: 'Саарал', hex: '#8E8A84', family: 'grey' }],
    sizes: [35, 36, 37, 38, 39, 40, 41], isNew: true, featured: true, ageDays: 0,
  },
  {
    id: 'w10', slug: 'ballet-flats', code: 'TG-W140', name: 'Хавтгай ултай балетка', audience: 'women', collections: ['women'], type: 'flats', price: 99000,
    description: 'Хөнгөн, нугардаг ултай балетка. Хаврын улиралд эргэн нийтлэгдэнэ.',
    features: ['Нугардаг ул', 'Зөөлөн арьс', 'Улирлаас гадуур нуусан'],
    colors: [{ id: 'black', name: 'Хар', hex: '#1E1E1E', family: 'black' }],
    sizes: W, isNew: false, featured: false, ageDays: 60, status: 'hidden',
  },
  // ── Men
  {
    id: 'm01', slug: 'leather-derby', code: 'TG-M501', name: 'Арьсан дерби туфль', audience: 'men', collections: ['men'], type: 'dress', price: 199000,
    description: 'Ажил, ёслолын хувцастай зохицох сонгодог дерби туфль. Гөлгөр арьс, нимгэн ул.',
    features: ['Гадар: гөлгөр арьс', 'Үдээстэй', 'Албан ёсны хувцаслалтад'],
    colors: [{ id: 'black', name: 'Хар', hex: '#141414', family: 'black' }, { id: 'brown', name: 'Хүрэн', hex: '#5B3923', family: 'brown' }],
    sizes: M, isNew: false, featured: true, ageDays: 12,
  },
  {
    id: 'm02', slug: 'suede-chelsea-men', code: 'TG-M530', name: 'Илгэн челси ботинк', audience: 'men', collections: ['men', 'seasonal'], type: 'ankle-boots', price: 219000,
    description: 'Зөөлөн илгэн гадартай челси ботинк. Жинс, өмдтэй аль алинтай нь өдөр тутам өмсөхөд тохирно.',
    features: ['Гадар: илгэ', 'Уян хажуу оёдол', 'Резин ул'],
    colors: [{ id: 'brown', name: 'Хүрэн', hex: '#6F4A2E', family: 'brown' }],
    sizes: M, isNew: false, featured: false, ageDays: 18,
  },
  {
    id: 'm03', slug: 'lace-up-winter-boot', code: 'DEMO-07', name: 'Үдээстэй өвлийн ботинк', audience: 'men', collections: ['men', 'seasonal'], type: 'winter-boots', price: 249000,
    description: 'Зузаан ултай, дулаан доторлогоотой эрэгтэй өвлийн ботинк. Хотын өвөлд бат бөх, тогтвортой.',
    features: ['Дулаан доторлогоо', 'Зузаан хээтэй ул', 'Ус нэвтрүүлэхгүй гадар'],
    colors: [{ id: 'brown', name: 'Хүрэн', hex: '#5C3B22', family: 'brown' }, { id: 'black', name: 'Хар', hex: '#171717', family: 'black' }],
    sizes: M, isNew: true, featured: true, ageDays: 2,
  },
  {
    id: 'm04', slug: 'penny-loafer-men', code: 'TG-M520', name: 'Эрэгтэй арьсан лофер', audience: 'men', collections: ['men'], type: 'loafers', price: 179000,
    description: 'Үдээсгүй, өмсөхөд хялбар арьсан лофер. Хагас албан ёсны хувцаслалтад.',
    features: ['Гөлгөр арьс', 'Үдээсгүй', 'Зөөлөн дотор ул'],
    colors: [{ id: 'black', name: 'Хар', hex: '#151515', family: 'black' }],
    sizes: M, isNew: false, featured: false, ageDays: 26,
  },
  {
    id: 'm05', slug: 'minimal-sneaker-men', code: 'TG-M710', name: 'Энгийн загварын пүүз', audience: 'men', collections: ['men'], type: 'sneakers', price: 169000,
    description: 'Цэвэр хэлбэртэй, өдөр тутмын пүүз. Ажил, амралт хоёуланд нь тохирно.',
    features: ['Зөөлөн дотор ул', 'Бат бөх оёдол', 'Өдөр тутамд'],
    colors: [{ id: 'white', name: 'Цагаан', hex: '#F3F1EC', family: 'white' }, { id: 'black', name: 'Хар', hex: '#1A1A1A', family: 'black' }],
    sizes: M, isNew: true, featured: false, ageDays: 5,
  },
  // ── Sport
  {
    id: 's01', slug: 'court-volley', code: 'TG-S801', name: 'Волейболын заалны пүүз', audience: 'unisex', collections: ['sport', 'women', 'men'], type: 'sport', price: 189000,
    description: 'Заалны спортод зориулсан, барьцалдалт сайтай резин ултай пүүз. Үсрэлт, хурдан хөдөлгөөнд тогтвортой.',
    features: ['Заалны резин ул', 'Өсгийн хэсэгт дэмжлэг', 'Агааржуулалттай дээд тал'],
    colors: [{ id: 'white-pink', name: 'Цагаан / ягаан', hex: '#F1D3D8', family: 'pink' }, { id: 'white', name: 'Цагаан', hex: '#F2F2F0', family: 'white' }],
    sizes: [36, 37, 38, 39, 40, 41, 42, 43, 44], isNew: true, featured: true, ageDays: 1,
  },
  {
    id: 's02', slug: 'road-runner', code: 'TG-S820', name: 'Гүйлтийн пүүз', audience: 'unisex', collections: ['sport'], type: 'sport', price: 209000,
    description: 'Хөнгөн, зөөлөвч сайтай гүйлтийн пүүз. Өдөр тутмын дасгал, алхалтад ч тохиромжтой.',
    features: ['Зөөлөвчтэй ул', 'Хөнгөн тор дээд тал', 'Гэрэл ойлгогч хэсэгтэй'],
    colors: [{ id: 'black', name: 'Хар', hex: '#1D1D1D', family: 'black' }, { id: 'grey', name: 'Саарал', hex: '#A7A6A1', family: 'grey' }],
    sizes: [36, 37, 38, 39, 40, 41, 42, 43, 44, 45], isNew: false, featured: true, ageDays: 11,
  },
  {
    id: 's03', slug: 'trail-runner', code: 'TG-S840', name: 'Уулын гүйлтийн пүүз', audience: 'men', collections: ['sport', 'men'], type: 'sport', price: 229000,
    description: 'Шороо, чулуутай замд барьцалдалт сайтай гүн хээтэй ул. Хотоос гадуурх аялалд.',
    features: ['Гүн хээтэй ул', 'Хамрын хамгаалалт', 'Хурдан хатдаг материал'],
    colors: [{ id: 'grey', name: 'Саарал', hex: '#7E7D78', family: 'grey' }],
    sizes: M, isNew: false, featured: false, ageDays: 34,
  },
  {
    id: 's04', slug: 'daily-trainer', code: 'TG-S860', name: 'Өдөр тутмын спорт пүүз', audience: 'women', collections: ['sport', 'women'], type: 'sport', price: 159000,
    description: 'Фитнесс, алхалт, өдөр тутамд — хөнгөн бөгөөд уян хатан спорт пүүз.',
    features: ['Уян хатан ул', 'Хөнгөн жин', 'Агааржуулалттай'],
    colors: [{ id: 'pink', name: 'Ягаан', hex: '#E4AEB8', family: 'pink' }, { id: 'white', name: 'Цагаан', hex: '#F4F3F0', family: 'white' }],
    sizes: [36, 37, 38, 39, 40], isNew: false, featured: false, ageDays: 14,
  },
  // ── Kids
  {
    id: 'k01', slug: 'kids-velcro-sneaker', code: 'TG-K901', name: 'Хүүхдийн наалттай пүүз', audience: 'kids', collections: ['kids'], type: 'kids', price: 79000,
    description: 'Наалттай тул хүүхэд өөрөө өмсөж чадна. Хөнгөн, уян хатан ул.',
    features: ['Наалттай бэхэлгээ', 'Хөнгөн ул', 'Цэцэрлэг, сургуульд'],
    colors: [{ id: 'white', name: 'Цагаан', hex: '#F2F1ED', family: 'white' }, { id: 'navy', name: 'Хар хөх', hex: '#2E3A52', family: 'blue' }],
    sizes: K, isNew: false, featured: false, ageDays: 20,
  },
  {
    id: 'k02', slug: 'kids-winter-boot', code: 'DEMO-08', name: 'Хүүхдийн дулаан гутал', audience: 'kids', collections: ['kids', 'seasonal'], type: 'kids', price: 99000,
    description: 'Дулаан доторлогоотой, гулсдаггүй ултай хүүхдийн өвлийн гутал. Цасан дээр тоглоход тохиромжтой.',
    features: ['Дулаан доторлогоо', 'Гулсдаггүй ул', 'Наалттай'],
    colors: [{ id: 'red', name: 'Улаан', hex: '#9C2F27', family: 'red' }, { id: 'black', name: 'Хар', hex: '#1E1E1E', family: 'black' }],
    sizes: K, isNew: true, featured: false, ageDays: 3,
  },
  {
    id: 'k03', slug: 'girls-party-shoe', code: 'TG-K940', name: 'Охидын гоёлын гутал', audience: 'kids', collections: ['kids'], type: 'kids', price: 69000,
    description: 'Шинэ жилийн баяр, тоглолтод зориулсан гялалзсан гоёлын гутал.',
    features: ['Зөөлөн дотор ул', 'Наалттай оосор', 'Баярын арга хэмжээнд'],
    colors: [{ id: 'silver', name: 'Мөнгөлөг', hex: '#C8C8CA', family: 'silver' }],
    sizes: [26, 27, 28, 29, 30, 31, 32, 33], isNew: true, featured: false, ageDays: 6,
  },
  // ── Seasonal unisex
  {
    id: 'u01', slug: 'hiking-boot', code: 'TG-U950', name: 'Уулын гутал', audience: 'unisex', collections: ['seasonal', 'sport'], type: 'winter-boots', price: 239000,
    description: 'Уулын аялал, хотын өвөлд — шагай бэхэлсэн, ус нэвтрүүлэхгүй гадартай гутал.',
    features: ['Шагайны дэмжлэг', 'Ус нэвтрүүлэхгүй гадар', 'Гүн хээтэй ул'],
    colors: [{ id: 'brown', name: 'Хүрэн', hex: '#6A4B33', family: 'brown' }],
    sizes: [36, 37, 38, 39, 40, 41, 42, 43, 44, 45], isNew: false, featured: false, ageDays: 40,
  },
];

/**
 * Stage A.2: the 2-minute owner demo uses 8 models — six with TUGCH's own photos (p01–p06)
 * and two placeholders (m03, k02) that show the "photo missing" state. The other
 * definitions stay for reference but are not seeded.
 */
export const DEMO_IDS = ['p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'm03', 'k02'];

export function buildProducts(now: Date): Product[] {
  return seeds.filter((x) => DEMO_IDS.includes(x.id)).map(({ ageDays, status, colors, ...s }) => {
    const created = new Date(now.getTime() - ageDays * 86400000 - 3600000 * 3).toISOString();
    return {
      ...s,
      colors: colors.map((c) => ({ ...c, images: c.images ?? [`${s.id}-${c.id}-1`, `${s.id}-${c.id}-2`] })),
      status: status ?? 'published',
      createdAt: created,
      updatedAt: created,
      sample: true,
    };
  });
}
