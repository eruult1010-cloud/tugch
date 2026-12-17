# Demonstration guide — TUGCH Stage A

About 20 minutes. The goal is to show the owners three things a generated template cannot: their **trust problem is designed into the flow**, the **notebook becomes a live inventory**, and **Messenger chaos becomes a queue their five staff can work through**.

## Before the meeting (5 min)

1. Open the demo and click **Демо** on the right edge, then **Анхны төлөв** to restore the sample data. Order timestamps are regenerated relative to the current time.
2. Open a **second tab** at `#admin`. Changes made in one tab appear in the other within the same browser.
3. If possible, open the storefront on a phone, or narrow a browser window to about 390px.
4. Be ready to say this plainly: **products and photos are samples**. Their real catalogue, photos, bank details and two branch addresses are the inputs Stage B needs.
5. Same-day wording depends on the time. Before 17:00 Ulaanbaatar time the site shows "Өнөөдөр хүргэх боломжтой". After 17:00 it shows "Маргааш хүргэгдэх төлөвтэй". The cut-off can be changed in **Тохиргоо**.

## Script

| # | Where | Do | Say |
|---|---|---|---|
| 1 | Home | Scroll slowly from the hero to the trust strip, the categories and the order steps. | "The first screen answers 'can I trust this?': three branches, 100+ models, same-day cut-off, delivery fee. Lower down: we confirm first, you pay after." |
| 2 | Шинэ / Эмэгтэй | Filter by size **37**, then colour **Хар**, then **Бүгдийг цэвэрлэх**. Try the search. | "Filters use real stock. Size 37 shows only shoes that have a 37 in some branch." |
| 3 | Product (Алтлаг тэмдэгтэй туфль) | Switch to **Хар** (40 is crossed out), back to **Шаргал бор**, pick **37**. | "Sold-out sizes can't be chosen. Customers see which branch has their size. Open the size chart." |
| 4 | Cart | **Сагсанд нэмэх**, the drawer opens; go to **Сагс үзэх** and change quantity. | "The cart survives a refresh. Delivery 15,000₮, or free if collected." |
| 5 | Checkout | **Тест мэдээлэл бөглөх**, choose UB delivery + district, review, **Захиалга илгээх**. | "No payment at this point. Note the demo notice. The customer gets an order number and three clear sentences about what happens next." |
| 6 | Dashboard → Захиалга | Use the success page's **Демо: ажилтны самбарт нээх**, or the other tab. | "The order is in the queue with a notification. No more scrolling through Messenger to find it." |
| 7 | Order detail | Show stock per branch per item, then **Баталгаажуулж нөөцлөх**. | "The moderator checks the shelf, calls the customer and confirms. The stock is now *reserved* and can't be sold twice in store." |
| 8 | Үлдэгдэл | Select the product and colour: see the reserved dot ●2 in the matrix and the **Дижитал дэвтэр** rows. | "This is the paper notebook: size × branch, every change logged with who and when." |
| 9 | Бараа → Шинэ бараа | Name, price, preset sizes, **Зураг оруулах** (a photo from a phone works), **Салбар 1-д хэмжээ бүрээс 2**, **Бараа нэмэх**. | "A new arrival goes online in under a minute." |
| 10 | Storefront | Click the toast's **Дэлгүүрт харах**, or open **Шинэ**. Then change a price inline in **Бараа** and hide a product with the switch. | "Publish, hide and price changes are live immediately." |
| 11 | Phone / 390px | Walk the mobile menu, filter drawer, swipe gallery, sticky purchase bar and checkout. Show the dashboard's bottom tabs. | "Mobile is designed in its own right, not shrunk from desktop. Staff can work from their phones." |

## Optional moments

- **Roles.** Switch to **Энхжин (Модератор)** in the dashboard. Prices, publishing, payment verification, stock counts, reports and settings lock, but confirming orders, receiving stock and recording sales still work. "This switcher is for the demo; production uses real logins."
- **Payment and fulfilment.** On the confirmed order, **Төлбөр баталгаажуулах**, then **Хүргэлтэд гаргах** (stock deducted once), then **Хүргэгдсэн**. The customer's tracking page (**Хэрэглэгчид харагдах байдал**) updates at each step.
- **In-store sale.** In **Дэлгүүрийн борлуулалт**, search `TG-W101`, tap a size and record the sale. The branch stock drops.
- **Settings.** Edit the announcement messages or the UB fee, then show them live in the storefront header and the cart.
- **Reports.** Size demand ("which sizes sell") helps with reordering. These are labelled demo data.

## Expected questions

- **"Is this real?"** The flows are real. The data is a demo in this browser. Stage B connects a server database, real logins, the real catalogue and photos, and order notifications to staff phones.
- **"QPay?"** Not in Stage A, by design: the business confirms before payment. The order model already tracks payment status separately, so QPay can be added later without redesigning the flow.
- **"Our other two branches?"** Their addresses are deliberately not invented. Enter them in **Салбарууд**, switch on **Хаяг баталгаажсан** and they appear in the storefront and the pickup options.
- **"Return policy?"** Not shown, because it hasn't been confirmed. Size exchange is shown as available, with conditions "to be confirmed by staff".
