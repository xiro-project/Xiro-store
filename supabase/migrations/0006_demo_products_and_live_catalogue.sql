-- Separate demo catalogue records from real XIRO products.
-- Existing catalogue rows are the demo items currently shown in the storefront.
alter table public.products
  add column if not exists is_demo boolean not null default false;

update public.products
set is_demo = true
where is_demo = false;

create index if not exists products_storefront_live_idx
  on public.products(is_demo, is_active, created_at desc);
