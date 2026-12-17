/**
 * Stage A.2 verification — runs the 2-minute owner demo for real, on a touch-emulated
 * phone and on desktop, plus reduced motion, missing-photo state and the offline file.
 *
 *   BASE_URL=http://localhost:5173 OFFLINE_FILE=dist-single/index.html node tests/e2e-a2.mjs
 *
 * Writes tests/report-a2.json and screenshots to tests/screens-a2/.
 * A check only says PASS if it actually ran and its assertion held.
 */
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = await import('/opt/npm-tools/node_modules/playwright/index.mjs')); }

const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const OFFLINE = process.env.OFFLINE_FILE ? resolve(process.env.OFFLINE_FILE) : null;
const EXE = process.env.CHROME_PATH;
const OUT = new URL('./screens-a2/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const PENDING = 'Хүсэлт хүлээн авлаа, үлдэгдлийг шалгаад баталгаажуулна';

const results = [];
const check = (area, name, ok, detail = '') => { results.push({ area, name, status: ok ? 'PASS' : 'FAIL', detail: String(detail) }); console.log(`${ok ? 'PASS' : 'FAIL'}  [${area}] ${name}${detail ? ` — ${detail}` : ''}`); };
const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--disable-background-networking'] });

const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const DESKTOP = { viewport: { width: 1440, height: 900 } };

async function setup(opts, label) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.goto(`${BASE}/#home`, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  const act = (loc) => (opts.hasTouch ? loc.tap() : loc.click());
  const go = async (h, w = 800) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(w); };
  const db = () => page.evaluate(() => JSON.parse(localStorage.getItem('tugch.demo.db')));
  return { ctx, page, errors, act, go, db, label };
}
const cellOf = (d, key, b) => d.inventory[key]?.[b] ?? { onHand: 0, reserved: 0 };
const free = (d, key, b) => { const c = cellOf(d, key, b); return c.onHand - c.reserved; };

/** Tap target is ≥ 44px and nothing covers its centre. */
async function tappable(page, loc) {
  // Bring it to the middle of the screen first, the way a thumb would find it.
  await loc.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(500);
  const box = await loc.boundingBox();
  if (!box) return 'not visible';
  const hit = await loc.evaluate((el) => { const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === el || el.contains(t)); });
  if (box.height < 44 && box.width < 44) return `${Math.round(box.width)}×${Math.round(box.height)}px`;
  return hit ? '' : 'covered by another element';
}

async function runFlow(env, variant) {
  const { page, act, go, db, label } = env;
  const A = label;
  // ── Missing-photo state ──
  await go('home', 1500);
  const ph = await page.evaluate(() => {
    const phs = [...document.querySelectorAll('.ph[role="img"]')];
    const imgs = [...document.querySelectorAll('img')];
    return { count: phs.length, labelled: phs.filter((e) => /эх зураг дутуу/i.test(e.getAttribute('aria-label') || '')).length, visibleTag: [...document.querySelectorAll('.ph-t')].some((e) => e.textContent.includes('Эх зураг дутуу') && getComputedStyle(e).display !== 'none'), broken: imgs.filter((i) => i.complete && i.naturalWidth === 0).length };
  });
  check(A, 'Зураг дутуу үед тэмдэглэгээтэй placeholder (aria-label + харагдах шошго), эвдэрсэн зураг 0', ph.count > 0 && ph.labelled === ph.count && ph.visibleTag && ph.broken === 0, JSON.stringify(ph));
  // Lazy images only load near the viewport: bring each one into view and wait for it to decode.
  await page.evaluate(async () => {
    for (const img of [...document.querySelectorAll('img')]) {
      img.scrollIntoView({ block: 'center', behavior: 'instant' });
      await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(600);
  const photos = await page.evaluate(() => [...document.querySelectorAll('img')].map((i) => ({ src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0, alt: i.alt, loading: i.getAttribute('loading'), ratio: (() => { const r = i.parentElement.getBoundingClientRect(); return +(r.width / r.height).toFixed(2); })() })));
  const local = photos.every((x) => /\.webp($|\?)/.test(x.src) || x.src.startsWith('data:image/webp'));
  check(A, 'ТУГЧ-ийн зургууд локал WebP-ээр ачаалагдана, эвдэрсэн 0', photos.length >= 8 && photos.every((x) => x.ok) && local, `${photos.length} зураг, ${photos.filter((x) => !x.ok).length} эвдэрсэн`);
  check(A, 'Зураг бүр alt тексттэй', photos.every((x) => x.alt && x.alt.length > 3), photos.filter((x) => !x.alt).length + ' alt-гүй');
  check(A, 'Каталогийн зураг 1:1 харьцаатай, эхний дэлгэцээс доош lazy loading', photos.filter((x) => x.ratio === 1).length >= 8 && photos.some((x) => x.loading === 'lazy'), `${photos.filter((x) => x.ratio === 1).length} дөрвөлжин, ${photos.filter((x) => x.loading === 'lazy').length} lazy`);
  await page.screenshot({ path: `${OUT}${A}-01-home.png` });

  // ── Product, out-of-stock sizes ──
  await go('p-bow-heels', 1300);
  await act(page.getByRole('button', { name: 'Бордо', exact: true }));
  await page.waitForTimeout(300);
  const oos = page.getByRole('button', { name: 'Хэмжээ 39 — дууссан' });
  check(A, 'Үлдэгдэлгүй хэмжээ (Бордо 39) идэвхгүй', await oos.isDisabled());
  if (variant === 'mobile') { await oos.tap({ force: true }); await page.waitForTimeout(200); }
  else await oos.click({ force: true });
  check(A, 'Идэвхгүй хэмжээг дарахад сонгогдохгүй', (await oos.getAttribute('aria-pressed')) !== 'true');
  await act(page.getByRole('button', { name: 'Үнэгүй хүсэлт илгээх' }).first());
  await page.waitForTimeout(500);
  check(A, 'Хэмжээ сонгоогүй бол хүсэлт илгээхгүй, сануулна', await page.getByText('Хэмжээгээ сонгоно уу.').isVisible());
  await act(page.getByRole('button', { name: 'Хар', exact: true }));
  await page.waitForTimeout(300);
  check(A, 'Хар өнгийн 40 хэмжээ идэвхгүй', await page.getByRole('button', { name: 'Хэмжээ 40 — дууссан' }).isDisabled());
  await act(page.getByRole('button', { name: 'Бордо', exact: true }));
  await page.waitForTimeout(300);

  // ── Path 1: request → approve ──
  const size = 36;
  const sizeBtn = page.getByRole('button', { name: new RegExp(`^Хэмжээ ${size}`) });
  if (variant === 'mobile') check(A, `Хэмжээний товч дарагдана (≥44px, халхлагдаагүй)`, (await tappable(page, sizeBtn)) === '', await tappable(page, sizeBtn));
  await act(sizeBtn);
  await page.waitForTimeout(400);
  const reqBtn = page.getByRole('button', { name: 'Үнэгүй хүсэлт илгээх' }).first();
  if (variant === 'mobile') check(A, 'Хүсэлтийн товч дарагдана', (await tappable(page, reqBtn)) === '', await tappable(page, reqBtn));
  await page.screenshot({ path: `${OUT}${A}-02-pdp.png` });
  const before = await db();
  const K36 = `p02|burgundy|${size}`;
  await act(reqBtn);
  await page.waitForTimeout(800);
  const sheet = page.getByRole('dialog', { name: 'Үнэгүй хүсэлт' });
  check(A, 'Хүсэлтийн цонх нээгдэнэ (зохиомол холбоо барих түгжээтэй)', (await sheet.isVisible()) && (await sheet.getByText('Демо хэрэглэгч').isVisible()) && !(await sheet.locator('input[type=text], input:not([type]), textarea').count()));
  await page.screenshot({ path: `${OUT}${A}-03-request.png` });
  await act(sheet.getByRole('button', { name: 'Үнэгүй хүсэлт илгээх' }));
  await page.waitForTimeout(1800);
  check(A, `Батлахаас өмнө “${PENDING}” харагдана`, await page.getByRole('heading', { name: PENDING }).isVisible());
  const num1 = decodeURIComponent(await page.evaluate(() => location.hash.replace('#order-', '')));
  let d = await db();
  const o1 = d.orders.find((o) => o.number === num1);
  check(A, 'Хүсэлт хадгалагдсан: төлөв “new”, төлбөр 0, зөвхөн зохиомол хэрэглэгч, нөөцлөөгүй', o1 && o1.status === 'new' && o1.customer.name === 'Демо хэрэглэгч' && o1.customer.phone === '99000000' && o1.allocations.length === 0 && cellOf(d, K36, 'b1').reserved === cellOf(before, K36, 'b1').reserved, num1);
  await page.screenshot({ path: `${OUT}${A}-04-pending.png` });

  await go(`admin-order-${num1}`, 1300);
  const grid = await page.evaluate(() => [...document.querySelectorAll('button[aria-label^="Хэмжээ "][aria-label*="Салбар"]')].map((b) => b.getAttribute('aria-label')));
  const want = ['b1', 'b2', 'b3'].map((b, i) => `Хэмжээ ${size}, Салбар ${i + 1}: ${free(d, K36, b)} ширхэг`);
  check(A, 'Админ 3 салбарын жишээ үлдэгдлийг (хэмжээ × салбар) харна, тоо өгөгдөлтэй таарна', want.every((w) => grid.includes(w)), want.join(' | '));
  await page.screenshot({ path: `${OUT}${A}-05-admin-check.png`, fullPage: variant !== 'mobile' });
  const approve = page.getByRole('button', { name: 'Батлах — салбарт нөөцлөх' });
  if (variant === 'mobile') check(A, 'Батлах товч дарагдана', (await tappable(page, approve)) === '', await tappable(page, approve));
  await act(approve);
  await page.waitForTimeout(900);
  d = await db();
  const o1b = d.orders.find((o) => o.number === num1);
  check(A, 'Гараар батлахад Салбар 1-д 1 ширхэг нөөцлөгдөнө', o1b.status === 'confirmed' && cellOf(d, K36, 'b1').reserved === cellOf(before, K36, 'b1').reserved + 1, JSON.stringify(cellOf(d, K36, 'b1')));
  await go(`order-${num1}`, 1000);
  check(A, 'Хэрэглэгчийн хуудас “Захиалга баталгаажлаа” болж шинэчлэгдэнэ', await page.getByRole('heading', { name: 'Захиалга баталгаажлаа' }).isVisible());

  // ── Path 2: requested branch/size can't be confirmed → alternative ──
  await go('p-bow-heels', 1200);
  await act(page.getByRole('button', { name: 'Бордо', exact: true }));
  await act(page.getByRole('button', { name: /^Хэмжээ 37/ }));
  await page.waitForTimeout(300);
  await act(page.getByRole('button', { name: 'Үнэгүй хүсэлт илгээх' }).first());
  await page.waitForTimeout(800);
  await act(page.getByRole('dialog', { name: 'Үнэгүй хүсэлт' }).getByRole('button', { name: 'Үнэгүй хүсэлт илгээх' }));
  await page.waitForTimeout(1600);
  const num2 = decodeURIComponent(await page.evaluate(() => location.hash.replace('#order-', '')));
  await go(`admin-order-${num2}`, 1300);
  const K37 = 'p02|burgundy|37';
  d = await db();
  check(A, 'Хүссэн салбарт (Салбар 1) 37 байхгүй тул “Санал илгээх” горим идэвхжинэ', free(d, K37, 'b1') === 0 && await page.getByRole('button', { name: 'Санал илгээх' }).isVisible());
  if (variant === 'desktop') {
    // Offer a different size instead (38 at Салбар 1).
    await act(page.getByRole('button', { name: 'Хэмжээ 38, Салбар 1: 1 ширхэг' }));
    await page.waitForTimeout(300);
  }
  await act(page.getByRole('button', { name: 'Санал илгээх' }));
  await page.waitForTimeout(900);
  d = await db();
  const o2 = d.orders.find((o) => o.number === num2);
  check(A, 'Санал илгээхэд төлөв “proposed”, нөөц хийгдэхгүй', o2.status === 'proposed' && o2.allocations.length === 0, JSON.stringify(o2.proposal));
  await page.screenshot({ path: `${OUT}${A}-06-proposal-admin.png`, fullPage: variant !== 'mobile' });
  if (variant === 'desktop') {
    await go(`order-${num2}`, 1000);
    check(A, 'Хэрэглэгч саналыг харна (хүссэн 37 → санал 38)', await page.getByRole('heading', { name: 'Танд өөр хувилбар санал болгож байна' }).isVisible() && await page.getByText('Хэмжээ 38').isVisible());
    await page.screenshot({ path: `${OUT}${A}-07-proposal-customer.png` });
    const fr = free(d, 'p02|burgundy|38', 'b1');
    await act(page.getByRole('button', { name: 'Зөвшөөрөх' }));
    await page.waitForTimeout(1000);
    d = await db();
    const o2b = d.orders.find((o) => o.number === num2);
    check(A, 'Зөвшөөрөхөд хэмжээ 38 болж, Салбар 1-д нөөцлөгдөн баталгаажна', o2b.status === 'confirmed' && o2b.items[0].size === 38 && free(d, 'p02|burgundy|38', 'b1') === fr - 1);
  } else {
    // Branch proposal (Салбар 2), customer declines by phone — staff record it.
    check(A, 'Санал: Салбар 2-оос авах', o2.proposal?.branchId === 'b2' && o2.proposal?.size === 37, JSON.stringify(o2.proposal));
    await act(page.getByRole('button', { name: 'Татгалзсан' }));
    await page.waitForTimeout(900);
    d = await db();
    check(A, 'Утсаар татгалзсаныг бүртгэхэд хүсэлт цуцлагдана, нөөц өөрчлөгдөхгүй', d.orders.find((o) => o.number === num2).status === 'cancelled' && free(d, K37, 'b2') === free(before, K37, 'b2'));
    await go(`order-${num2}`, 900);
    check(A, 'Хэрэглэгчийн хуудас “Хүсэлт цуцлагдсан”', await page.getByRole('heading', { name: 'Хүсэлт цуцлагдсан' }).isVisible());
  }

  // ── Reset ──
  await go('home', 900);
  if (variant === 'mobile') { await act(page.getByRole('button', { name: 'Цэс нээх' })); await page.waitForTimeout(700); await act(page.getByRole('button', { name: /Демо удирдлага/ })); }
  else await act(page.getByRole('button', { name: 'Үзүүлэх горим' }));
  await page.waitForTimeout(500);
  await act(page.getByRole('button', { name: 'Анхны төлөв' }));
  await page.waitForTimeout(400);
  await act(page.getByRole('button', { name: 'Тийм, шинэчлэх' }));
  await page.waitForTimeout(900);
  d = await db();
  const client = await page.evaluate(() => JSON.parse(localStorage.getItem('tugch.demo.client')));
  check(A, 'Reset: жишээ өгөгдөл сэргэнэ (8 загвар, 8 жишээ захиалга, 36/Салбар 1 = 2, миний хүсэлт 0)', d.products.length === 8 && d.orders.length === 8 && free(d, K36, 'b1') === 2 && client.myOrders.length === 0, `${d.products.length} загвар, ${d.orders.length} захиалга`);
}

// ── Desktop + mobile runs ──
for (const [opts, label] of [[DESKTOP, 'desktop'], [MOBILE, 'mobile']]) {
  const env = await setup(opts, label);
  try { await runFlow(env, label); } catch (e) { check(label, 'Урсгал тасалдалгүй дууссан', false, e.message.split('\n')[0]); }
  check(label, 'Console алдаагүй', env.errors.length === 0, env.errors.slice(0, 3).join(' | '));
  await env.ctx.close();
}

// ── Mobile hero headline + overflow at 360 / 390 ──
for (const w of [360, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/#home`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2200);
  const r = await p.evaluate(() => {
    const h1 = document.querySelector('h1');
    const lines = [...h1.querySelectorAll(':scope > span')];
    const clipped = lines.filter((l) => {
      const box = l.getBoundingClientRect();
      const range = document.createRange(); range.selectNodeContents(l);
      return [...range.getClientRects()].some((t) => t.top < box.top - 0.5 || t.bottom > box.bottom + 0.5 || t.right > box.right + 0.5 || t.left < box.left - 0.5);
    }).length;
    const hb = h1.getBoundingClientRect();
    return { clipped, lines: lines.length, h1Right: Math.round(hb.right), vw: innerWidth, overflow: document.documentElement.scrollWidth - innerWidth, text: h1.textContent };
  });
  check(`mobile-${w}`, 'Hero гарчиг тасрахгүй (мөр бүрийн бичвэр clip хүрээн дотор)', r.clipped === 0 && r.h1Right <= r.vw, JSON.stringify(r));
  check(`mobile-${w}`, 'Хэвтээ гүйлгээ (overflow) байхгүй', r.overflow <= 0, `${r.overflow}px`);
  const cta = p.getByRole('button', { name: 'Гутал сонгож үзэх' });
  check(`mobile-${w}`, 'Hero товч дарагдана', (await tappable(p, cta)) === '', await tappable(p, cta));
  await p.screenshot({ path: `${OUT}hero-${w}.png` });
  for (const h of ['p-bow-heels', 'checkout', 'admin', 'admin-orders', 'track']) {
    await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(500);
    const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (o > 0) check(`mobile-${w}`, `#${h} overflow`, false, `${o}px`);
  }
  await ctx.close();
}

// ── Reduced motion ──
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/#home`, { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('h1');
  await p.waitForTimeout(120);
  const early = await p.evaluate(() => {
    const clip = [...document.querySelectorAll('main *')].filter((e) => /inset\(100%|inset\(0% 0% 100%/.test(e.style.clipPath || '')).length;
    const lines = [...document.querySelectorAll('h1 > span > span')].map((s) => getComputedStyle(s).transform);
    return { clip, moved: lines.filter((t) => t !== 'none' && !/matrix\(1, 0, 0, 1, 0, 0\)/.test(t)).length };
  });
  check('reduced-motion', 'Hero гарчиг хөдөлгөөнгүй шууд харагдана', early.moved === 0, JSON.stringify(early));
  check('reduced-motion', 'Зургийн clip/zoom reveal хийгдэхгүй', early.clip === 0, JSON.stringify(early));
  const t1 = await p.locator('div.bg-ink p').first().textContent();
  await p.waitForTimeout(6000);
  const t2 = await p.locator('div.bg-ink p').first().textContent();
  check('reduced-motion', 'Зарлалын мөр автоматаар эргэлдэхгүй', t1 === t2, t1);
  await p.evaluate(() => window.scrollTo(0, 2200)); await p.waitForTimeout(400);
  const hidden = await p.evaluate(() => [...document.querySelectorAll('main li')].filter((li) => { const r = li.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight && getComputedStyle(li.firstElementChild ?? li).opacity === '0'; }).length);
  check('reduced-motion', 'Гүйлгэхэд контент шууд харагдана (opacity 0 үлдэхгүй)', hidden === 0, `${hidden} hidden`);
  await ctx.close();
}

// ── Offline single-file preview ──
if (OFFLINE && existsSync(OFFLINE)) {
  const ctx = await browser.newContext({ ...MOBILE, offline: true });
  const p = await ctx.newPage();
  const net = [];
  const errs = [];
  p.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) net.push(r.url()); });
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`file://${OFFLINE}#p-bow-heels`);
  await p.waitForTimeout(1800);
  const fontsOk = await p.evaluate(async () => {
    const a = await document.fonts.load('16px "Manrope Variable"', 'Өү₮');
    const b = await document.fonts.load('32px "Noto Serif Display Variable"', 'Өү₮');
    return a.length > 0 && b.length > 0 && [...a, ...b].every((f) => f.status === 'loaded');
  });
  const offPhotos = await p.evaluate(() => [...document.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth > 0 && i.src.startsWith('data:image/webp')).length);
  check('offline', 'Offline файлд ТУГЧ-ийн зургууд шингэсэн (data: WebP), сүлжээгүй харагдана', offPhotos > 0, `${offPhotos} зураг`);
  check('offline', 'Дангаар нээгдэх HTML сүлжээгүй (offline) ачаална, фонт суулгагдсан', fontsOk && await p.getByRole('heading', { level: 1 }).isVisible(), `fonts ${fontsOk}`);
  await p.getByRole('button', { name: 'Бордо', exact: true }).tap();
  await p.getByRole('button', { name: /^Хэмжээ 36/ }).tap();
  await p.getByRole('button', { name: 'Үнэгүй хүсэлт илгээх' }).first().tap();
  await p.waitForTimeout(800);
  await p.getByRole('dialog', { name: 'Үнэгүй хүсэлт' }).getByRole('button', { name: 'Үнэгүй хүсэлт илгээх' }).tap();
  await p.waitForTimeout(1500);
  const ok1 = await p.getByRole('heading', { name: PENDING }).isVisible();
  const num = decodeURIComponent(await p.evaluate(() => location.hash.replace('#order-', '')));
  await p.evaluate((n) => { location.hash = `admin-order-${n}`; }, num); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'Батлах — салбарт нөөцлөх' }).tap(); await p.waitForTimeout(800);
  const st = await p.evaluate((n) => JSON.parse(localStorage.getItem('tugch.demo.db')).orders.find((o) => o.number === n)?.status, num);
  check('offline', 'Offline файлд хүсэлт → админ батлах урсгал ажиллана', ok1 && st === 'confirmed', `${num} → ${st}`);
  check('offline', 'Гадаад сүлжээний хүсэлт 0 (hotlink, CDN байхгүй)', net.length === 0, net.slice(0, 3).join(', '));
  check('offline', 'Console алдаагүй', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
}

await browser.close();
const pass = results.filter((r) => r.status === 'PASS').length;
writeFileSync(new URL('./report-a2.json', import.meta.url), JSON.stringify({ base: BASE, offline: OFFLINE, ranAt: new Date().toISOString(), pass, fail: results.length - pass, results }, null, 2));
console.log(`\n${pass}/${results.length} PASS`);
process.exit(pass === results.length ? 0 : 1);
