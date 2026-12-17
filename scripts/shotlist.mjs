// Generates docs/PHOTO_SHOTLIST.md from the sample catalogue (node --experimental-strip-types scripts/shotlist.mjs)
import { mkdirSync, writeFileSync } from 'node:fs';
const { buildProducts } = await import('../src/data/seed/products.ts');
const ps = buildProducts(new Date());
let md = '# Photo shot list — TUGCH Stage A\n\nEach product colour needs **2 photos** (main + second angle/detail). Name files exactly as the key below, put them in one folder and run `node scripts/prepare-photos.mjs <folder>`. When the real catalogue replaces the sample products, the same naming rule applies to the new product ids.\n\n**How to shoot (consistency matters more than equipment):** plain light background (white or warm grey), daylight or two soft lights, camera at shoe height, shoe facing left, the whole shoe in frame with space around it, vertical (4:5) orientation. Photo 2: three-quarter angle or a close-up of material/detail. Do not edit colours, reshape or remove logos.\n\n| Key | Product | Colour |\n|---|---|---|\n';
for (const p of ps) for (const c of p.colors) for (const k of c.images) md += `| \`${k}\` | ${p.name} (${p.code}) | ${c.name} |\n`;
md += '\n## Editorial slots (campaign / lifestyle / store photos)\n\n| Key | Where it appears |\n|---|---|\n';
for (const [k, v] of [['ed-hero', 'Homepage hero (crops between 4:5 and 1:1)'], ['ed-cat-women', 'Category tile — Эмэгтэй (3:4)'], ['ed-cat-men', 'Category tile — Эрэгтэй (3:4)'], ['ed-cat-winter', 'Category tile — Өвөл (3:4)'], ['ed-cat-sport', 'Category tile — Спорт (3:4)'], ['ed-cat-kids', 'Category tile — Хүүхэд (3:4)'], ['ed-women', 'Full-width women banner (21:8 desktop, 4:5 mobile)'], ['ed-men', 'Men section portrait (4:5)']]) md += `| \`${k}\` | ${v} |\n`;
mkdirSync('docs', { recursive: true });
writeFileSync('docs/PHOTO_SHOTLIST.md', md);
console.log(`${ps.reduce((a, p) => a + p.colors.length * 2, 0)} product photo keys + 8 editorial`);
