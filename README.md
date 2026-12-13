# Shopex — One store, endless choices

Production e-commerce store for textiles, cosmetics, electronics and jewellery.

**Stack:** Next.js 16 (App Router) · Supabase (Postgres, Auth, Storage) · Razorpay · Tailwind CSS 4 · Vercel

## What's inside

**Storefront:** home, category pages, search, filters and sort, product pages with gallery and size/shade options, wishlist, bag drawer, checkout (Razorpay or cash on delivery), coupons, guest order page, order tracking, email-code sign-in, account with order history, policy pages (needed for Razorpay activation), SEO (sitemap, robots, product structured data).

**Admin (`/admin`):** dashboard (revenue, orders, to-ship, low stock, 30-day chart), orders (status, courier, tracking, packing slip, cancel → restock), products (create/edit, photo upload, options, details, live/featured toggles), inventory (add/remove/set stock with reason, full stock history), categories, coupons.

**Safety built in**
- Prices, coupons and stock are always worked out in the database (`place_order`), never trusted from the browser.
- Stock is reserved when an order is placed, so two people can't buy the last piece.
- Unpaid online orders release their stock after 30 minutes (Vercel cron).
- Razorpay payments are verified by signature, and the webhook confirms orders even if the customer closes the tab. Repeated webhooks are safe.
- Row-level security on every table; admin pages and actions check the user's role.

## Go-live checklist

### 1. Supabase
1. Create a project at supabase.com (region: Mumbai `ap-south-1`).
2. **SQL Editor** → run `supabase/migrations/0001_init.sql`, then `supabase/seed.sql` (sample products; skip if you want an empty store).
3. **Authentication → Providers → Email**: enabled. **Authentication → URL configuration**: set Site URL to your domain and add `https://YOUR-DOMAIN/auth/callback` to redirect URLs.
4. **Authentication → Email templates → Magic Link**: include `{{ .Token }}` so customers get the 6-digit code.
5. For real email volume, set up custom SMTP (Resend, Amazon SES, etc.) under **Project Settings → Auth → SMTP**.
6. Copy the URL, anon key and service-role key from **Project Settings → API**.

### 2. Make yourself admin
Sign in once on the site at `/login`, then in the SQL Editor:
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@yourmail.com');
```
Use `role = 'staff'` for team members who manage orders and stock.

### 3. Razorpay
1. Complete KYC at dashboard.razorpay.com. They review your website, so deploy it first with the policy pages live.
2. **Account & Settings → API Keys**: generate keys. Start with **Test mode** keys.
3. **Webhooks → Add**: URL `https://YOUR-DOMAIN/api/webhooks/razorpay`, choose a secret, events `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`.
4. Test with Razorpay's test cards/UPI, then swap in **Live** keys and a live webhook.

### 4. Deploy on Vercel
1. Push this folder to a GitHub repo, then import it in Vercel.
2. Add every variable from `.env.example` in **Settings → Environment Variables**.
3. Deploy, then connect your domain. The cron in `vercel.json` runs automatically (`CRON_SECRET` protects it).

### 5. Before launch
- Edit `lib/site.ts`: legal name, address, GSTIN, phone, WhatsApp, email, fees.
- Have `lib/policies.ts` (shipping, returns, privacy, terms) checked by your CA or lawyer.
- Upload real product photos (4:5 portrait, at least 1200 px tall) from Admin → Products.
- Delete or edit the sample products and the `SHOPEX10` coupon.
- Place one test order each with Razorpay test mode and COD, then cancel them from admin.

## Run locally
```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev                  # http://localhost:3000
```

## Where things live
| Path | What |
|---|---|
| `app/(store)` | Customer pages |
| `app/admin` | Admin panel and its server actions (`actions.ts`) |
| `app/api` | Checkout, quote, payment verify, Razorpay webhook, cron, newsletter |
| `lib/site.ts` | Business details and fees |
| `lib/policies.ts` | Policy page text |
| `supabase/migrations` | Database schema, security rules and order functions |

All amounts are stored in **paise** (₹1 = 100).
