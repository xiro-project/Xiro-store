-- Secure, atomic checkout. Prices and stock are always read from the database.
-- Only signed-in customers can create orders; no client-side table inserts are allowed.
create or replace function public.create_xiro_order(
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_shipping_address jsonb,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(12,2) := 0;
  v_shipping numeric(12,2) := 60;
  v_total numeric(12,2);
  v_item jsonb;
  v_variant public.product_variants%rowtype;
  v_product public.products%rowtype;
  v_qty integer;
  v_name text;
  v_color text;
  v_size text;
  v_price numeric(12,2);
begin
  if v_user_id is null then
    raise exception 'Sign in is required to place an order' using errcode = '28000';
  end if;
  if length(trim(coalesce(p_customer_name,''))) < 2 then
    raise exception 'Please enter your full name';
  end if;
  if length(regexp_replace(coalesce(p_customer_phone,''), '\D', '', 'g')) < 8 then
    raise exception 'Please enter a valid phone number';
  end if;
  if p_shipping_address is null or jsonb_typeof(p_shipping_address) <> 'object'
     or length(trim(coalesce(p_shipping_address->>'city',''))) < 2
     or length(trim(coalesce(p_shipping_address->>'address',''))) < 5 then
    raise exception 'A complete shipping address is required';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Your cart is empty or contains too many items';
  end if;
  -- Reject duplicate variant IDs so a crafted cart cannot validate the same
  -- stock row multiple times and then deduct it repeatedly during checkout.
  if exists (
    select 1
    from jsonb_array_elements(p_items) as item(value)
    group by item.value->>'variant_id'
    having count(*) > 1
  ) then
    raise exception 'A product option appears more than once in your cart';
  end if;

  -- Lock every requested variant while validating to prevent overselling.
  for v_item in select value from jsonb_array_elements(p_items) loop
    if coalesce(v_item->>'variant_id','') !~* '^[0-9a-f-]{36}$' then
      raise exception 'Invalid product option';
    end if;
    v_qty := (v_item->>'quantity')::integer;
    if v_qty < 1 or v_qty > 20 then raise exception 'Invalid item quantity'; end if;
    select * into v_variant from public.product_variants
      where id = (v_item->>'variant_id')::uuid and is_active = true for update;
    if not found then raise exception 'A selected product option is unavailable'; end if;
    select * into v_product from public.products
      where id = v_variant.product_id and is_active = true;
    if not found then raise exception 'A selected product is unavailable'; end if;
    if v_variant.stock < v_qty then
      raise exception 'Insufficient stock for % / %', v_variant.color_name, v_variant.size;
    end if;
    v_subtotal := v_subtotal + (v_product.price * v_qty);
  end loop;

  -- Shipping is a server-controlled default; never trust a browser-supplied total.
  select coalesce(nullif(value->>'fee','')::numeric, 60) into v_shipping
    from public.store_settings where key = 'shipping';
  v_shipping := greatest(coalesce(v_shipping,60),0);
  v_total := v_subtotal + v_shipping;
  v_order_number := 'XIR-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));

  insert into public.orders(
    order_number,user_id,customer_name,customer_email,customer_phone,
    shipping_address,subtotal,shipping_fee,total,payment_method,payment_status,order_status
  ) values (
    v_order_number,v_user_id,trim(p_customer_name),nullif(trim(coalesce(p_customer_email,'')),''),
    trim(p_customer_phone),p_shipping_address,v_subtotal,v_shipping,v_total,'cod','pending','pending'
  ) returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;
    select * into v_variant from public.product_variants
      where id = (v_item->>'variant_id')::uuid for update;
    select * into v_product from public.products where id = v_variant.product_id;
    update public.product_variants set stock = stock - v_qty where id = v_variant.id;
    insert into public.order_items(
      order_id,product_id,variant_id,product_name,color_name,size,quantity,unit_price,line_total
    ) values (
      v_order_id,v_product.id,v_variant.id,v_product.name,v_variant.color_name,
      v_variant.size,v_qty,v_product.price,v_product.price*v_qty
    );
  end loop;
  return v_order_id;
end;
$$;

revoke all on function public.create_xiro_order(text,text,text,jsonb,jsonb) from public, anon;
grant execute on function public.create_xiro_order(text,text,text,jsonb,jsonb) to authenticated;
