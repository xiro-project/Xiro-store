# XIRO Store

React + Vite storefront for Cloudflare Workers with Supabase Auth and a secure cash-on-delivery checkout RPC.

## Current scope
- Bilingual Arabic/English storefront and product catalogue.
- Variant selection and local cart.
- Supabase email/password sign-up and sign-in.
- Authenticated cash-on-delivery order submission through `create_xiro_order`.
- The database calculates prices, shipping, totals, validates active products and stock, locks variants, decrements stock, and writes order rows atomically.

## Required setup
1. Run `supabase/migrations/0001_initial_schema.sql` in the Supabase SQL Editor if the schema is not already installed.
2. Run `supabase/migrations/0002_secure_checkout.sql` in the Supabase SQL Editor.
3. In Supabase Authentication, configure the site URL and allowed redirect URLs for the deployed domain. Configure email confirmation according to the desired account flow.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the Vite build. The publishable key is intended for browser use; never put a service-role/secret key in frontend code.
5. Install dependencies and build with `npm install && npm run build`.
6. Deploy with `npx wrangler deploy`.

## Important limitations
- This release supports cash on delivery only. Online payments are not enabled; do not mark online payments as supported until a payment provider and server-side webhook verification are integrated.
- Admin dashboard and order-management interface are not included in this release yet. Product administration remains through Supabase until that is built.
- Before public launch, verify RLS policies, promote only the intended admin profile using the Supabase SQL Editor, test sign-up/email confirmation, and test checkout with disposable products and accounts.
- Shipping defaults to 60 EGP. It can be configured by setting `store_settings` row `key='shipping'` with JSON value such as `{"fee":75}`.

## Admin dashboard
The admin screen is available at `/admin` on the same Worker deployment. It checks `profiles.role` before loading data and supports creating a product with its first stock variant and updating order status. To grant access, first create the account through the storefront, then run this in Supabase SQL Editor using that account's Auth user UUID:

```sql
update public.profiles set role = 'admin' where id = 'AUTH_USER_UUID';
```

Do not promote an account you do not control. Product editing, bulk variant management, image uploads, and a separate admin deployment remain future work.
