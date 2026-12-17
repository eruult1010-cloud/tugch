/** Formatting helpers. All business time is Asia/Ulaanbaatar regardless of the viewer's device zone. */
export const TZ = 'Asia/Ulaanbaatar';

/** 180000 -> "180,000₮" (local convention: comma thousands, ₮ suffix, no space). */
export function tug(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return `${Math.round(n).toLocaleString('en-US')}₮`;
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

const MONTHS = ['1-р сар', '2-р сар', '3-р сар', '4-р сар', '5-р сар', '6-р сар', '7-р сар', '8-р сар', '9-р сар', '10-р сар', '11-р сар', '12-р сар'];

export interface UBParts { year: number; month: number; day: number; hour: number; minute: number; weekday: number }

/** Wall-clock parts in Ulaanbaatar for any instant. */
export function ubParts(d: Date | string | number = new Date()): UBParts {
  const date = d instanceof Date ? d : new Date(d);
  const f = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short',
  });
  const p: Record<string, string> = {};
  for (const { type, value } of f.formatToParts(date)) p[type] = value;
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { year: +p.year, month: +p.month, day: +p.day, hour: +p.hour % 24, minute: +p.minute, weekday: wd };
}

const pad = (n: number) => String(n).padStart(2, '0');

export function ubTime(d: Date | string | number = new Date()) { const p = ubParts(d); return `${pad(p.hour)}:${pad(p.minute)}`; }
export function ubDate(d: Date | string | number = new Date()) { const p = ubParts(d); return `${p.year}.${pad(p.month)}.${pad(p.day)}`; }
export function ubDateTime(d: Date | string | number) { return `${ubDate(d)} · ${ubTime(d)}`; }
export function ubDayLabel(d: Date | string | number) { const p = ubParts(d); return `${MONTHS[p.month - 1]}ын ${p.day}`; }
/** Same calendar day in Ulaanbaatar. */
export function sameUBDay(a: Date | string | number, b: Date | string | number) {
  const x = ubParts(a), y = ubParts(b);
  return x.year === y.year && x.month === y.month && x.day === y.day;
}
/** YYMMDD in Ulaanbaatar, used in order numbers. */
export function ubStamp(d: Date | string | number = new Date()) { const p = ubParts(d); return `${String(p.year).slice(2)}${pad(p.month)}${pad(p.day)}`; }

export function relativeTime(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Дөнгөж сая';
  if (m < 60) return `${m} минутын өмнө`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} цагийн өмнө`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'Өчигдөр';
  if (d < 7) return `${d} өдрийн өмнө`;
  return ubDate(iso);
}

/** "9911 2233" grouping for an 8-digit Mongolian number. */
export function phoneFmt(raw: string) {
  const d = raw.replace(/\D/g, '');
  if (d.length === 8) return `${d.slice(0, 4)} ${d.slice(4)}`;
  if (d.length === 11 && d.startsWith('976')) return `+976 ${d.slice(3, 7)} ${d.slice(7)}`;
  return raw;
}

export function sizeRange(sizes: number[]): string {
  if (!sizes.length) return '';
  const s = [...sizes].sort((a, b) => a - b);
  return s.length === 1 ? `${s[0]}` : `${s[0]}–${s[s.length - 1]}`;
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function slugify(s: string) {
  const map: Record<string, string> = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'j',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',ө:'u',п:'p',р:'r',с:'s',т:'t',у:'u',ү:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'sh',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya' };
  return s.toLowerCase().split('').map((c) => map[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'product';
}
