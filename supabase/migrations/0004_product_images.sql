-- Unlimited XIRO product gallery images, optionally grouped by color.
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_name text,
  image_url text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_sort_idx
  on public.product_images(product_id, sort_order, created_at);
alter table public.product_images enable row level security;
drop policy if exists "public read product images" on public.product_images;
create policy "public read product images" on public.product_images
  for select using (
    exists (select 1 from public.products p
      where p.id = product_images.product_id and (p.is_active or public.is_xiro_admin()))
  );
drop policy if exists "admin manage product images" on public.product_images;
create policy "admin manage product images" on public.product_images
  for all using (public.is_xiro_admin()) with check (public.is_xiro_admin());
grant select, insert, update, delete on public.product_images to authenticated;
grant select on public.product_images to anon;
