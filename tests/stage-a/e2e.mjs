/**
 * End-to-end demo verification (Playwright).
 *   BASE_URL=http://localhost:5173 node tests/e2e.mjs
 * Drives the storefront and admin through the UI exactly as a presenter would,
 * then inspects the shared demo database in localStorage to prove the numbers agree.
 * Writes tests/report.json and screenshots to tests/screens/.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = await import('/opt/npm-tools/node_modules/playwright/index.mjs')); }

const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const EXE = process.env.CHROME_PATH; // optional system Chrome
const OUT = new URL('./screens/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const results = [];
const consoleErrors = [];
function check(name, ok, detail = '') { results.push({ name, ok: !!ok, detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`); }

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--disable-background-networking'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));

const go = async (hash, wait = 700) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(wait); };
const db = () => page.evaluate(() => JSON.parse(localStorage.getItem('tugch.demo.db')));
const cellOf = (d, key, b) => d.inventory[key]?.[b] ?? { onHand: 0, reserved: 0 };
const sumKey = (d, key) => Object.values(d.inventory[key] ?? {}).reduce((a, c) => ({ onHand: a.onHand + c.onHand, reserved: a.reserved + c.reserved }), { onHand: 0, reserved: 0 });
const shot = (n, full = false) => page.screenshot({ path: `${OUT}${n}.png`, fullPage: full });

// ── 0. Fresh state ──────────────────────────────────────────────────────────
await page.goto(`${BASE}/#home`, { waitUntil: 'networkidle' });
await page.evaluate(() => { localStorage.clear(); });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
check('Homepage renders hero headline', await page.getByRole('heading', { level: 1 }).filter({ hasText: 'Алхам бүрд' }).isVisible());
check('Announcement bar shows configured message', await page.getByText('17:00 хүртэл', { exact: false }).first().isVisible());
await shot('01-home');

// ── 1. Catalogue filters ────────────────────────────────────────────────────
await go('shop-women', 1200);
const count = async () => Number((await page.locator('main').getByText(/^\d+ бараа$/).first().textContent()).split(' ')[0]);
const before = await count();
check('Women collection lists products', before > 0, `${before} бараа`);
await page.locator('aside[aria-label="Шүүлтүүр"]').getByRole('button', { name: '40', exact: true }).click();
await page.waitForTimeout(700);
const size40 = await count();
const d0 = await db();
const expected40 = d0.products.filter((p) => p.status === 'published' && p.collections.includes('women') && p.colors.some((c) => {
  const k = `${p.id}|${c.id}|40`; return Object.values(d0.inventory[k] ?? {}).some((x) => x.onHand - x.reserved > 0);
})).length;
check('Size filter (40) matches stock data', size40 === expected40, `${size40} shown / ${expected40} expected`);
await page.locator('aside[aria-label="Шүүлтүүр"]').getByRole('button', { name: 'Хар' }).click();
await page.waitForTimeout(600);
const black = await count();
check('Colour filter narrows results', black <= size40, `${black}`);
await page.getByRole('button', { name: 'Бүгдийг цэвэрлэх' }).click();
await page.waitForTimeout(600);
check('Clear filters restores list', (await count()) === before);
await page.getByLabel('Эрэмбэлэх').selectOption('price-asc');
await page.waitForTimeout(600);
const prices = await page.locator('main article p.num').allTextContents();
const nums = prices.map((t) => Number(t.replace(/\D/g, ''))).filter(Boolean);
check('Sort by price ascending', nums.every((n, i) => i === 0 || nums[i - 1] <= n), nums.slice(0, 5).join(', '));
// Empty state
await page.locator('aside[aria-label="Шүүлтүүр"]').getByRole('button', { name: '26', exact: true }).count().then(async (n) => { if (!n) return; });
await page.getByLabel('Эрэмбэлэх').selectOption('featured');

// Search overlay
await go('home', 600);
await page.getByRole('button', { name: 'Хайх' }).first().click();
await page.waitForTimeout(500);
await page.getByLabel('Хайх үг').fill('челси');
await page.waitForTimeout(500);
check('Live search shows results', (await page.getByRole('dialog', { name: 'Бараа хайх' }).locator('li').count()) >= 2);
await page.getByLabel('Хайх үг').press('Enter');
await page.waitForTimeout(1200);
check('Search submits to catalogue with query chip', await page.getByRole('button', { name: '“челси” шүүлтүүр хасах' }).isVisible());
await page.getByLabel('Хайх үг').count();
await go('shop', 600);
// empty result state
await page.getByRole('button', { name: 'Хайх' }).first().click();
await page.getByLabel('Хайх үг').fill('zzzz');
await page.getByLabel('Хайх үг').press('Enter');
await page.waitForTimeout(900);
check('Empty results state', await page.getByText('Тохирох бараа олдсонгүй').isVisible());
await shot('02-empty');

// ── 2. Product page: variants ───────────────────────────────────────────────
await go('p-gold-buckle-pumps', 1200);
await page.getByRole('button', { name: 'Хар', exact: true }).click();
await page.waitForTimeout(300);
check('Sold-out size disabled (black 40)', await page.getByRole('button', { name: 'Хэмжээ 40 — дууссан' }).isDisabled());
await page.getByRole('button', { name: 'Шаргал бор' }).click();
await page.getByRole('button', { name: 'Сагсанд нэмэх' }).first().click();
await page.waitForTimeout(400);
check('Add without size asks for size', await page.getByText('Хэмжээгээ сонгоно уу.').isVisible());
await page.getByRole('button', { name: /^Хэмжээ 37/ }).click();
await page.waitForTimeout(300);
check('Branch availability shown for variant', await page.getByText(/Шаргал бор · 37 — нийт/).isVisible());
await shot('03-pdp');
await page.getByRole('button', { name: 'Сагсанд нэмэх' }).first().click();
await page.waitForTimeout(1200);
check('Cart drawer opens after add', await page.getByRole('dialog', { name: 'Сагс' }).isVisible());
await shot('04-cart-drawer');
await page.keyboard.press('Escape');
await page.waitForTimeout(500);

// ── 3. Cart ────────────────────────────────────────────────────────────────
await go('cart', 900);
await page.getByRole('button', { name: 'Нэмэх' }).first().click();
await page.waitForTimeout(400);
const totalTxt = await page.locator('aside').getByText(/Нийт/).locator('..').textContent();
const d1 = await db();
const price = d1.products.find((p) => p.id === 'w01').price;
check('Cart quantity edit + subtotal', totalTxt.replace(/\D/g, '').includes(String(price * 2 + 15000)), totalTxt);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(900);
check('Cart survives refresh', (await page.evaluate(() => JSON.parse(localStorage.getItem('tugch.demo.client')).cart[0]?.qty)) === 2);

// ── 4. Checkout ────────────────────────────────────────────────────────────
await go('checkout', 900);
await page.getByRole('button', { name: 'Үргэлжлүүлэх' }).click();
await page.waitForTimeout(300);
check('Checkout validates phone', await page.getByText('8 оронтой утасны дугаар оруулна уу.').isVisible());
await page.getByRole('button', { name: 'Тест мэдээлэл бөглөх' }).click();
await page.getByRole('button', { name: 'Үргэлжлүүлэх' }).click();
await page.waitForTimeout(700);
await page.getByLabel('Дүүрэг').selectOption('Баянгол');
await page.getByLabel('Хаяг').fill('3-р хороо, 12-р байр (демо)');
await shot('05-checkout-delivery');
await page.getByRole('button', { name: 'Үргэлжлүүлэх' }).click();
await page.waitForTimeout(700);
check('Demo notice before submit', await page.getByText('Демо захиалга', { exact: true }).isVisible());
await page.getByRole('button', { name: 'Захиалга илгээх' }).click();
await page.waitForTimeout(2200);
check('Success message 1', await page.getByText('Таны захиалгыг хүлээн авлаа.').isVisible());
check('Success message 2', await page.getByText('Манай ажилтан барааны үлдэгдлийг шалгаад тантай холбогдоно.').isVisible());
check('Success message 3', await page.getByText('Захиалга баталгаажсаны дараа төлбөрийн мэдээллийг хүлээн авна.').isVisible());
const number = decodeURIComponent(await page.evaluate(() => location.hash.replace('#order-', '')));
check('Persistent order number created', /^TG-\d{6}-\d{3}$/.test(number), number);
await shot('06-success');
let d2 = await db();
const ord = d2.orders.find((o) => o.number === number);
check('Order stored with correct total', ord && ord.total === price * 2 + 15000 && ord.status === 'new', ord?.total);
check('Cart cleared after order', (await page.evaluate(() => JSON.parse(localStorage.getItem('tugch.demo.client')).cart.length)) === 0);
const KEY = 'w01|nude|37';
const k0 = sumKey(d2, KEY);

// ── 5. Admin: order appears, confirm → reserve ──────────────────────────────
await go('admin-orders', 1000);
check('New order listed in admin', await page.getByRole('link', { name: number }).first().isVisible());
check('Notification created', d2.notifications.some((n) => n.title === 'Шинэ вэб захиалга' && n.body.startsWith(number)));
await go(`admin-order-${number}`, 1000);
await shot('07-admin-order');
await page.getByRole('button', { name: 'Баталгаажуулж нөөцлөх' }).click();
await page.waitForTimeout(900);
d2 = await db();
const o2 = d2.orders.find((o) => o.number === number);
const k1 = sumKey(d2, KEY);
check('Confirm reserves stock (reserved +2, on-hand unchanged)', o2.status === 'confirmed' && k1.reserved === k0.reserved + 2 && k1.onHand === k0.onHand, JSON.stringify({ k0, k1 }));
await go(`order-${number}`, 900);
check('Customer tracking reflects confirmation', await page.getByText('Үлдэгдэл шалгаж баталгаажсан').first().isVisible());
await go(`admin-order-${number}`, 900);
await page.getByRole('button', { name: 'Төлбөр баталгаажуулах' }).click();
await page.waitForTimeout(400);
await page.getByRole('dialog').getByRole('button', { name: 'Баталгаажуулах' }).click();
await page.waitForTimeout(700);
await page.getByRole('button', { name: 'Хүргэлтэд гаргах' }).click();
await page.waitForTimeout(700);
d2 = await db();
const k2 = sumKey(d2, KEY);
check('Ship deducts stock once (on-hand −2, reserved −2)', k2.onHand === k0.onHand - 2 && k2.reserved === k0.reserved, JSON.stringify(k2));
await page.getByRole('button', { name: 'Хүргэгдсэн' }).click();
await page.waitForTimeout(700);
d2 = await db();
const k3 = sumKey(d2, KEY);
const o3 = d2.orders.find((o) => o.number === number);
check('Complete does not deduct again', o3.status === 'completed' && k3.onHand === k2.onHand && o3.stockCommitted, JSON.stringify(k3));

// ── 6. Admin edits reflect on storefront ────────────────────────────────────
await go('admin-products', 1000);
const row = page.locator('li', { has: page.getByRole('link', { name: 'Сонгодог хар туфль' }) });
await row.getByTitle('Үнэ засах').click();
await page.getByLabel('Шинэ үнэ').fill('109000');
await page.getByLabel('Шинэ үнэ').press('Enter');
await page.waitForTimeout(700);
await go('p-classic-black-pumps', 1000);
check('Price change visible on storefront', await page.getByText('109,000₮').first().isVisible());
await go('admin-products', 1000);
const row2 = page.locator('li', { has: page.getByRole('link', { name: 'Цагаан арьсан пүүз' }) });
await row2.getByRole('switch').click();
await page.waitForTimeout(600);
await go('p-white-leather-sneaker', 900);
check('Hidden product unavailable on storefront', await page.getByText('Энэ бараа одоогоор худалдаанд байхгүй').isVisible());
await go('shop-women', 1000);
check('Hidden product removed from catalogue', !(await page.getByRole('heading', { name: 'Цагаан арьсан пүүз' }).count()));

// ── 7. Create product with photo + opening stock ────────────────────────────
await go('admin-product-new', 1000);
await page.getByLabel('Нэр', { exact: true }).fill('Демо шинэ ботинк');
await page.getByLabel(/Үнэ/).fill('175000');
await page.getByRole('button', { name: 'Эмэгтэй 35–40' }).click();
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
await page.locator('input[type=file]').setInputFiles({ name: 'shoe.png', mimeType: 'image/png', buffer: png });
await page.waitForTimeout(700);
await page.getByRole('button', { name: 'Салбар 1-д хэмжээ бүрээс 2' }).click();
await shot('08-new-product');
await page.getByRole('button', { name: 'Бараа нэмэх' }).click();
await page.waitForTimeout(1500);
d2 = await db();
const np = d2.products.find((p) => p.name === 'Демо шинэ ботинк');
check('Product created with uploaded image + stock', np && np.colors[0].images[0]?.startsWith('data:image') && sumKey(d2, `${np.id}|${np.colors[0].id}|37`).onHand === 2, np?.id);
await go('shop-new', 1200);
check('New product appears in storefront immediately', await page.getByRole('heading', { name: 'Демо шинэ ботинк' }).isVisible());

// ── 8. Inventory ops ───────────────────────────────────────────────────────
await go('admin-inventory', 1000);
await page.getByRole('button', { name: /Алтлаг тэмдэгтэй туфль/ }).first().click();
await page.waitForTimeout(400);
await page.locator('main').getByRole('button', { name: 'Шаргал бор' }).click();
await page.waitForTimeout(300);
const IK = 'w01|nude|36';
let d3 = await db();
const b1 = cellOf(d3, IK, 'b1').onHand;
await page.getByRole('button', { name: 'Бараа хүлээн авах' }).click();
await page.getByRole('dialog').getByLabel('Хэмжээ').selectOption('36');
await page.getByRole('dialog').getByLabel('Тоо ширхэг').fill('3');
await page.getByRole('dialog').getByRole('button', { name: 'Бүртгэх' }).click();
await page.waitForTimeout(700);
d3 = await db();
check('Receive stock (+3)', cellOf(d3, IK, 'b1').onHand === b1 + 3);
const b2 = cellOf(d3, IK, 'b2').onHand;
await page.getByRole('button', { name: 'Салбар хооронд шилжүүлэх' }).click();
await page.getByRole('dialog').getByLabel('Хэмжээ').selectOption('36');
await page.getByRole('dialog').getByLabel('Хаанаас').selectOption('b1');
await page.getByRole('dialog').getByLabel('Хаашаа').selectOption('b2');
await page.getByRole('dialog').getByLabel('Тоо ширхэг').fill('2');
await page.getByRole('dialog').getByRole('button', { name: 'Шилжүүлэх' }).click();
await page.waitForTimeout(700);
d3 = await db();
check('Transfer moves 2 units between branches', cellOf(d3, IK, 'b1').onHand === b1 + 1 && cellOf(d3, IK, 'b2').onHand === b2 + 2);
// Matrix edit below reserved must fail: reserve first via a new order? Use direct check of a reserved cell from seed (w02 black 36 confirmed order).
const RK = 'w02|black|36';
const rb = Object.entries(d3.inventory[RK]).find(([, c]) => c.reserved > 0)?.[0];
if (rb) {
  await page.getByRole('button', { name: /Чулуун чимэглэлтэй/ }).first().click();
  await page.waitForTimeout(500);
  const bi = { b1: 'Салбар 1', b2: 'Салбар 2', b3: 'Салбар 3' }[rb];
  const input = page.getByLabel(`36 хэмжээ, ${bi}`);
  await input.fill('0');
  await input.press('Enter');
  await page.waitForTimeout(700);
  d3 = await db();
  check('Cannot count below reserved (no negative/over-promise)', cellOf(d3, RK, rb).onHand >= cellOf(d3, RK, rb).reserved && (await page.getByText('Гүйцэтгэх боломжгүй').count()) > 0);
}
const mv = d3.movements.length;
check('Movement ledger records operations', mv > 10 && d3.movements.some((m) => m.type === 'transfer-in'), `${mv} entries`);

// ── 9. Physical store sale ─────────────────────────────────────────────────
await go('admin-sales', 1000);
d3 = await db();
const SK = 'w01|nude|36';
const sb = cellOf(d3, SK, 'b1').onHand - cellOf(d3, SK, 'b1').reserved;
await page.getByLabel('Бараа хайх').fill('TG-W101');
await page.waitForTimeout(400);
await page.getByRole('button', { name: /Алтлаг тэмдэгтэй туфль/ }).first().click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: 'Шаргал бор' }).click();
await page.getByRole('button', { name: /^36/ }).click();
await page.getByRole('button', { name: 'Борлуулалт бүртгэх' }).last().click();
await page.waitForTimeout(800);
d3 = await db();
check('Store sale deducts branch stock', cellOf(d3, SK, 'b1').onHand - cellOf(d3, SK, 'b1').reserved === sb - 1 && d3.sales[0].lines[0].size === 36);
await shot('09-pos');

// ── 10. Cancellation releases reservation ──────────────────────────────────
const seededConfirmed = d3.orders.find((o) => o.status === 'confirmed');
if (seededConfirmed) {
  const al = seededConfirmed.allocations[0];
  const r0 = cellOf(d3, al.key, al.branchId).reserved;
  await go(`admin-order-${seededConfirmed.number}`, 900);
  await page.getByRole('button', { name: 'Захиалга цуцлах (нөөц чөлөөлөгдөнө)' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Цуцлах' }).click();
  await page.waitForTimeout(700);
  d3 = await db();
  check('Cancel releases reservation', cellOf(d3, al.key, al.branchId).reserved === r0 - al.qty);
}

// ── 11. Roles ──────────────────────────────────────────────────────────────
await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('tugch.demo.client')); c.activeStaffId = 'm1'; localStorage.setItem('tugch.demo.client', JSON.stringify(c)); });
await page.reload({ waitUntil: 'networkidle' });
await go('admin-products', 1000);
check('Moderator cannot edit price/publish', !(await page.getByTitle('Үнэ засах').count()) && !(await page.getByRole('switch').count()));
await go('admin-settings', 800);
check('Moderator settings locked', await page.getByText('Админ эрх шаардлагатай').first().isVisible());
await go('admin-reports', 800);
check('Moderator cannot open reports', await page.getByText('Тайланг зөвхөн админ харна.').isVisible());
await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('tugch.demo.client')); c.activeStaffId = 'a1'; localStorage.setItem('tugch.demo.client', JSON.stringify(c)); });
await page.reload({ waitUntil: 'networkidle' });

// ── 12. Settings → storefront ──────────────────────────────────────────────
await go('admin-settings', 900);
await page.getByLabel('Хотын хүргэлтийн төлбөр').fill('12000');
await page.getByRole('button', { name: 'Хадгалах' }).click();
await page.waitForTimeout(600);
await go('help-delivery', 1200);
check('Delivery fee setting reflected on storefront', await page.getByText('12,000₮').first().isVisible());

// ── 13. Browser history ────────────────────────────────────────────────────
await go('shop-men', 600); await go('p-leather-derby', 600);
await page.goBack(); await page.waitForTimeout(700);
check('Back button returns to previous view', (await page.evaluate(() => location.hash)) === '#shop-men' && await page.getByRole('heading', { level: 1, name: 'Эрэгтэй' }).isVisible());

// ── 14. Demo reset ─────────────────────────────────────────────────────────
await go('admin-settings', 800);
await page.getByRole('button', { name: 'Анхны төлөвт оруулах' }).click();
await page.getByRole('dialog').getByRole('button', { name: 'Тийм' }).click();
await page.waitForTimeout(900);
const d4 = await db();
check('Demo reset restores seed', !d4.products.some((p) => p.name === 'Демо шинэ ботинк') && d4.settings.delivery.ubFee === 15000 && d4.orders.length === 8);

// ── 15. Responsive sweep ───────────────────────────────────────────────────
const VIEWS = [360, 390, 768, 1024, 1440, 1920];
const PAGES = ['home', 'shop', 'shop-seasonal', 'p-sheepskin-boots', 'cart', 'checkout', 'stores', 'help', 'track', 'admin', 'admin-orders', 'admin-products', 'admin-product-new', 'admin-inventory', 'admin-sales', 'admin-reports', 'admin-settings', 'admin-staff'];
const rp = await ctx.newPage();
rp.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
rp.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
await rp.goto(`${BASE}/#home`, { waitUntil: 'networkidle' });
await rp.evaluate(() => { const c = JSON.parse(localStorage.getItem('tugch.demo.client') || '{}'); c.cart = [{ id: 'cl_t', productId: 'w09', colorId: 'chestnut', size: 38, qty: 1, addedAt: new Date().toISOString() }]; localStorage.setItem('tugch.demo.client', JSON.stringify(c)); });
const overflow = [];
for (const w of VIEWS) {
  await rp.setViewportSize({ width: w, height: w < 768 ? 844 : 900 });
  for (const h of PAGES) {
    await rp.evaluate((x) => { location.hash = x; }, h);
    await rp.waitForTimeout(450);
    const o = await rp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (o > 0) overflow.push(`${w}px #${h}: +${o}px`);
    if ((w === 390 || w === 1440) && ['home', 'p-sheepskin-boots', 'checkout', 'admin', 'admin-inventory'].includes(h)) await rp.screenshot({ path: `${OUT}r-${w}-${h}.png` });
  }
}
check('No horizontal overflow at 360–1920px (18 views each)', overflow.length === 0, overflow.join('; '));

// Small touch targets on mobile storefront
await rp.setViewportSize({ width: 390, height: 844 });
await rp.evaluate(() => { location.hash = 'p-sheepskin-boots'; }); await rp.waitForTimeout(800);
const tiny = await rp.evaluate(() => [...document.querySelectorAll('main button, header button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && (r.height < 32 || r.width < 32); }).map((b) => b.getAttribute('aria-label') || b.textContent.trim()).slice(0, 8));
check('Mobile PDP touch targets ≥ 32px', tiny.length === 0, tiny.join(', '));

// Reduced motion: content visible without animation
const rm = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const rmp = await rm.newPage();
await rmp.goto(`${BASE}/#home`, { waitUntil: 'networkidle' });
await rmp.waitForTimeout(600);
check('Reduced-motion: hero visible immediately', await rmp.getByRole('heading', { level: 1 }).isVisible());
await rm.close();

check('No console errors during run', consoleErrors.length === 0, consoleErrors.slice(0, 5).join(' | '));
await browser.close();

const passed = results.filter((r) => r.ok).length;
writeFileSync(new URL('./report.json', import.meta.url), JSON.stringify({ base: BASE, ranAt: new Date().toISOString(), passed, total: results.length, results }, null, 2));
console.log(`\n${passed}/${results.length} checks passed`);
process.exit(passed === results.length ? 0 : 1);
