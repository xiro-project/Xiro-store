-- Public delivery, admin-only uploads/deletes for XIRO product images.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'xiro-product-images',
  'xiro-product-images',
  true,
  10485760,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view XIRO product images" on storage.objects;
create policy "Public can view XIRO product images"
on storage.objects for select
using (bucket_id = 'xiro-product-images');

drop policy if exists "XIRO admin can upload product images" on storage.objects;
create policy "XIRO admin can upload product images"
on storage.objects for insert to authenticated
with check (bucket_id = 'xiro-product-images' and public.is_xiro_admin());

drop policy if exists "XIRO admin can update product images" on storage.objects;
create policy "XIRO admin can update product images"
on storage.objects for update to authenticated
using (bucket_id = 'xiro-product-images' and public.is_xiro_admin())
with check (bucket_id = 'xiro-product-images' and public.is_xiro_admin());

drop policy if exists "XIRO admin can delete product images" on storage.objects;
create policy "XIRO admin can delete product images"
on storage.objects for delete to authenticated
using (bucket_id = 'xiro-product-images' and public.is_xiro_admin());
