-- XIRO initial schema. Run in Supabase SQL Editor.
-- Public storefront reads only active catalog/content. Sensitive writes are admin/server controlled.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  address jsonb not null default '{}'::jsonb,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_ar text,
  slug text not null unique,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  name_ar text,
  description text,
  description_ar text,
  slug text not null unique,
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= price),
  cover_image text,
  images jsonb not null default '[]'::jsonb,
  is_active boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_name text not null,
  color_name_ar text,
  color_hex text,
  size text not null,
  sku text unique,
  stock integer not null default 0 check (stock >= 0),
  image_front text,
  image_back text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(product_id, color_name, size)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text,
  customer_phone text not null,
  shipping_address jsonb not null,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  shipping_fee numeric(12,2) not null default 0 check (shipping_fee >= 0),
  total numeric(12,2) not null check (total >= 0),
  currency text not null default 'EGP',
  payment_method text not null check (payment_method in ('cod','online')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded','partially_refunded')),
  order_status text not null default 'pending' check (order_status in ('pending','confirmed','processing','shipped','delivered','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  color_name text,
  size text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  line_total numeric(12,2) not null check (line_total >= 0)
);

create table if not exists public.refund_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  reason text not null,
  details text,
  status text not null default 'submitted' check (status in ('submitted','under_review','approved','rejected','return_processing','refund_completed')),
  admin_note text,
  refund_amount numeric(12,2) check (refund_amount is null or refund_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  email text not null,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open','in_progress','waiting_customer','resolved','closed')),
  admin_reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faq_items (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  question_ar text,
  answer text not null,
  answer_ar text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  label text,
  url text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.store_policies (
  id uuid primary key default gen_random_uuid(),
  policy_key text not null unique,
  title text not null,
  title_ar text,
  body text not null default '',
  body_ar text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists products_active_created_idx on public.products(is_active, created_at desc);
create index if not exists variants_product_idx on public.product_variants(product_id);
create index if not exists orders_user_created_idx on public.orders(user_id, created_at desc);
create index if not exists refunds_user_idx on public.refund_requests(user_id, created_at desc);
create index if not exists tickets_user_idx on public.support_tickets(user_id, created_at desc);

-- Create a profile automatically. Role is never accepted from signup metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- SECURITY DEFINER avoids recursive RLS when checking the admin role.
create or replace function public.is_xiro_admin()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Prevent customers from promoting themselves by editing their own profile.
create or replace function public.prevent_customer_role_change()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_xiro_admin() then
    raise exception 'Only an administrator can change account roles';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role before update on public.profiles
for each row execute procedure public.prevent_customer_role_change();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.refund_requests enable row level security;
alter table public.support_tickets enable row level security;
alter table public.faq_items enable row level security;
alter table public.social_links enable row level security;
alter table public.store_policies enable row level security;
alter table public.store_settings enable row level security;

-- Profiles: users can read/update their own non-role fields. Admin can manage all.
drop policy if exists "profile read own or admin" on public.profiles;
create policy "profile read own or admin" on public.profiles for select
using (id = auth.uid() or public.is_xiro_admin());
drop policy if exists "profile update own or admin" on public.profiles;
create policy "profile update own or admin" on public.profiles for update
using (id = auth.uid() or public.is_xiro_admin())
with check (id = auth.uid() or public.is_xiro_admin());

-- Public catalog read; admin writes.
drop policy if exists "public read active categories" on public.categories;
create policy "public read active categories" on public.categories for select using (is_active or public.is_xiro_admin());
drop policy if exists "admin manage categories" on public.categories;
create policy "admin manage categories" on public.categories for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());

drop policy if exists "public read active products" on public.products;
create policy "public read active products" on public.products for select using (is_active or public.is_xiro_admin());
drop policy if exists "admin manage products" on public.products;
create policy "admin manage products" on public.products for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());

drop policy if exists "public read active variants" on public.product_variants;
create policy "public read active variants" on public.product_variants for select using (
  (is_active and exists(select 1 from public.products p where p.id = product_id and p.is_active))
  or public.is_xiro_admin()
);
drop policy if exists "admin manage variants" on public.product_variants;
create policy "admin manage variants" on public.product_variants for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());

-- Customer reads only their own orders and items. Checkout creation/stock decrement
-- must be implemented in a trusted server-side Edge Function before enabling purchases.
drop policy if exists "customer read own orders" on public.orders;
create policy "customer read own orders" on public.orders for select
using (user_id = auth.uid() or public.is_xiro_admin());
drop policy if exists "admin manage orders" on public.orders;
create policy "admin manage orders" on public.orders for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());

drop policy if exists "customer read own order items" on public.order_items;
create policy "customer read own order items" on public.order_items for select
using (exists(select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()) or public.is_xiro_admin());
drop policy if exists "admin manage order items" on public.order_items;
create policy "admin manage order items" on public.order_items for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());

drop policy if exists "customer read own refunds" on public.refund_requests;
create policy "customer read own refunds" on public.refund_requests for select
using (user_id = auth.uid() or public.is_xiro_admin());
drop policy if exists "customer submit refund" on public.refund_requests;
create policy "customer submit refund" on public.refund_requests for insert
with check (auth.uid() is not null and user_id = auth.uid() and exists(
  select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
));
drop policy if exists "admin manage refunds" on public.refund_requests;
create policy "admin manage refunds" on public.refund_requests for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());

drop policy if exists "customer read own tickets" on public.support_tickets;
create policy "customer read own tickets" on public.support_tickets for select
using (user_id = auth.uid() or public.is_xiro_admin());
drop policy if exists "authenticated submit support ticket" on public.support_tickets;
create policy "authenticated submit support ticket" on public.support_tickets for insert
with check (auth.uid() is not null and user_id = auth.uid());
drop policy if exists "admin manage tickets" on public.support_tickets;
create policy "admin manage tickets" on public.support_tickets for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());

drop policy if exists "public read active faq" on public.faq_items;
create policy "public read active faq" on public.faq_items for select using (is_active or public.is_xiro_admin());
drop policy if exists "admin manage faq" on public.faq_items;
create policy "admin manage faq" on public.faq_items for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());

drop policy if exists "public read active social" on public.social_links;
create policy "public read active social" on public.social_links for select using (is_active or public.is_xiro_admin());
drop policy if exists "admin manage social" on public.social_links;
create policy "admin manage social" on public.social_links for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());

drop policy if exists "public read policies" on public.store_policies;
create policy "public read policies" on public.store_policies for select using (true);
drop policy if exists "admin manage policies" on public.store_policies;
create policy "admin manage policies" on public.store_policies for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());

drop policy if exists "public read settings" on public.store_settings;
create policy "public read settings" on public.store_settings for select using (key in ('storefront','appearance','shipping') or public.is_xiro_admin());
drop policy if exists "admin manage settings" on public.store_settings;
create policy "admin manage settings" on public.store_settings for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());

-- IMPORTANT: after the first trusted admin account is created, promote its profile
-- manually in SQL Editor: update public.profiles set role='admin' where id='AUTH_USER_UUID';
-- Never expose the service_role/secret key in browser code.
