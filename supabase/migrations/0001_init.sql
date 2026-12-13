-- =====================================================================
-- Shopex: core schema
-- Money is stored in paise (integer). ₹1 = 100 paise. Razorpay uses paise.
-- =====================================================================
create extension if not exists pgcrypto;

-- ---------- profiles & roles -----------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer','staff','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin','staff'));
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.phone)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- catalogue -----------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tagline text,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  brand text,
  description text not null default '',
  details jsonb not null default '[]'::jsonb,          -- [{label, value}]
  category_id uuid not null references public.categories(id) on delete restrict,
  price int not null check (price > 0),                -- selling price, paise
  mrp int not null check (mrp >= price),               -- list price, paise
  sku text unique,
  stock int not null default 0 check (stock >= 0),
  low_stock_threshold int not null default 5,
  options text[] not null default '{}',                -- e.g. sizes / shades
  option_label text,                                   -- e.g. 'Size', 'Shade'
  images text[] not null default '{}',
  badge text,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  rating numeric(2,1),
  rating_count int not null default 0,
  search tsvector generated always as (
    to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(brand,'') || ' ' || coalesce(description,''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id) where is_active;
create index products_search_idx on public.products using gin(search);
create index products_created_idx on public.products(created_at desc);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ---------- inventory ledger ----------------------------------------
create table public.inventory_movements (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products(id) on delete cascade,
  change int not null,
  stock_after int not null,
  reason text not null check (reason in ('restock','adjustment','sale','cancel_release','return','damage','initial')),
  note text,
  order_id uuid,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index inventory_movements_product_idx on public.inventory_movements(product_id, created_at desc);

-- ---------- coupons -------------------------------------------------
create table public.coupons (
  code text primary key check (code = upper(code)),
  description text,
  kind text not null check (kind in ('percent','flat')),
  value int not null check (value > 0),                -- percent (1-100) or paise
  max_discount int,                                    -- paise cap for percent coupons
  min_order int not null default 0,                    -- paise
  usage_limit int,
  used_count int not null default 0,
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- orders --------------------------------------------------
create sequence public.order_number_seq start 10001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('SX' || nextval('public.order_number_seq')),
  access_token uuid not null default gen_random_uuid(),  -- lets guests view their order
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  phone text not null,
  customer_name text not null,
  shipping_address jsonb not null,                       -- {line1,line2,city,state,pincode}
  subtotal int not null,
  discount int not null default 0,
  shipping_fee int not null default 0,
  cod_fee int not null default 0,
  total int not null check (total >= 0),
  coupon_code text references public.coupons(code),
  payment_method text not null check (payment_method in ('online','cod')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded')),
  status text not null default 'pending' check (status in ('pending','confirmed','packed','shipped','delivered','cancelled','returned')),
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  tracking_number text,
  courier text,
  admin_note text,
  stock_released boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_idx on public.orders(user_id, created_at desc);
create index orders_status_idx on public.orders(status, created_at desc);
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  product_slug text,
  image_url text,
  option text,
  unit_price int not null,
  quantity int not null check (quantity > 0)
);
create index order_items_order_idx on public.order_items(order_id);

create table public.newsletter_subscribers (
  email text primary key,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- Order placement: one transaction that reprices from the DB, applies the
-- coupon, and reserves stock. Called only by the server (service role).
-- p_items: [{product_id, quantity, option}]
-- =====================================================================
create or replace function public.place_order(
  p_user_id uuid,
  p_email text, p_phone text, p_name text, p_address jsonb,
  p_items jsonb, p_coupon text, p_payment_method text,
  p_free_shipping_min int, p_shipping_fee int, p_cod_fee int
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_item jsonb; v_prod public.products; v_qty int;
  v_subtotal int := 0; v_discount int := 0; v_shipping int; v_cod int := 0;
  v_coupon public.coupons; v_order public.orders;
begin
  if jsonb_array_length(p_items) = 0 then raise exception 'EMPTY_CART'; end if;

  -- price & lock every product row (ordered to avoid deadlocks)
  for v_item in select * from jsonb_array_elements(p_items) order by (value->>'product_id') loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 20 then raise exception 'BAD_QUANTITY'; end if;
    select * into v_prod from products where id = (v_item->>'product_id')::uuid and is_active for update;
    if not found then raise exception 'PRODUCT_UNAVAILABLE:%', v_item->>'product_id'; end if;
    if v_prod.stock < v_qty then raise exception 'OUT_OF_STOCK:%', v_prod.name; end if;
    v_subtotal := v_subtotal + v_prod.price * v_qty;
  end loop;

  if p_coupon is not null and p_coupon <> '' then
    select * into v_coupon from coupons where code = upper(p_coupon) for update;
    if not found or not v_coupon.is_active
       or (v_coupon.starts_at is not null and v_coupon.starts_at > now())
       or (v_coupon.expires_at is not null and v_coupon.expires_at < now())
       or (v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit)
       or v_subtotal < v_coupon.min_order then
      raise exception 'INVALID_COUPON';
    end if;
    if v_coupon.kind = 'percent' then
      v_discount := ((v_subtotal * v_coupon.value) / 10000) * 100;  -- whole rupees
      if v_coupon.max_discount is not null then v_discount := least(v_discount, v_coupon.max_discount); end if;
    else
      v_discount := least(v_coupon.value, v_subtotal);
    end if;
    update coupons set used_count = used_count + 1 where code = v_coupon.code;
  end if;

  v_shipping := case when v_subtotal - v_discount >= p_free_shipping_min then 0 else p_shipping_fee end;
  if p_payment_method = 'cod' then v_cod := p_cod_fee; end if;

  insert into orders (user_id, email, phone, customer_name, shipping_address, subtotal, discount,
                      shipping_fee, cod_fee, total, coupon_code, payment_method, status)
  values (p_user_id, lower(p_email), p_phone, p_name, p_address, v_subtotal, v_discount,
          v_shipping, v_cod, v_subtotal - v_discount + v_shipping + v_cod,
          nullif(upper(coalesce(p_coupon,'')),''), p_payment_method,
          case when p_payment_method = 'cod' then 'confirmed' else 'pending' end)
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    update products set stock = stock - v_qty where id = (v_item->>'product_id')::uuid returning * into v_prod;
    insert into order_items (order_id, product_id, product_name, product_slug, image_url, option, unit_price, quantity)
    values (v_order.id, v_prod.id, v_prod.name, v_prod.slug, v_prod.images[1], nullif(v_item->>'option',''), v_prod.price, v_qty);
    insert into inventory_movements (product_id, change, stock_after, reason, order_id)
    values (v_prod.id, -v_qty, v_prod.stock, 'sale', v_order.id);
  end loop;

  return v_order;
end $$;

-- Put reserved stock back (cancelled / failed / abandoned orders). Idempotent.
create or replace function public.release_order_stock(p_order_id uuid, p_reason text default 'cancel_release')
returns void language plpgsql security definer set search_path = public as $$
declare v_it record; v_stock int; v_order public.orders;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found or v_order.stock_released then return; end if;
  for v_it in select * from order_items where order_id = p_order_id and product_id is not null loop
    update products set stock = stock + v_it.quantity where id = v_it.product_id returning stock into v_stock;
    insert into inventory_movements (product_id, change, stock_after, reason, order_id, created_by)
    values (v_it.product_id, v_it.quantity, v_stock, p_reason, p_order_id, auth.uid());
  end loop;
  if v_order.coupon_code is not null then
    update coupons set used_count = greatest(used_count - 1, 0) where code = v_order.coupon_code;
  end if;
  update orders set stock_released = true where id = p_order_id;
end $$;

-- Admin stock adjustment with ledger entry.
create or replace function public.adjust_stock(p_product_id uuid, p_change int, p_reason text, p_note text)
returns int language plpgsql security definer set search_path = public as $$
declare v_stock int;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  update products set stock = stock + p_change where id = p_product_id returning stock into v_stock;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v_stock < 0 then raise exception 'NEGATIVE_STOCK'; end if;
  insert into inventory_movements (product_id, change, stock_after, reason, note, created_by)
  values (p_product_id, p_change, v_stock, p_reason, p_note, auth.uid());
  return v_stock;
end $$;

-- Dashboard numbers in one round trip.
create or replace function public.admin_stats(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  return jsonb_build_object(
    'revenue', coalesce((select sum(total) from orders where created_at > now() - make_interval(days => p_days)
                and status not in ('cancelled','returned') and (payment_status = 'paid' or payment_method = 'cod')), 0),
    'orders', (select count(*) from orders where created_at > now() - make_interval(days => p_days)
                and (payment_status = 'paid' or payment_method = 'cod')),
    'to_ship', (select count(*) from orders where status in ('confirmed','packed')),
    'low_stock', (select count(*) from products where is_active and stock <= low_stock_threshold),
    'daily', coalesce((select jsonb_agg(d order by d->>'day') from (
        select jsonb_build_object('day', to_char(date_trunc('day', created_at), 'YYYY-MM-DD'), 'revenue', sum(total), 'orders', count(*)) d
        from orders where created_at > now() - make_interval(days => p_days)
          and status not in ('cancelled','returned') and (payment_status = 'paid' or payment_method = 'cod')
        group by date_trunc('day', created_at)) s), '[]'::jsonb)
  );
end $$;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.newsletter_subscribers enable row level security;

create policy "own profile read"   on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "admin profile all"  on public.profiles for all using (public.is_admin()) with check (public.is_admin());

create policy "public categories" on public.categories for select using (is_active or public.is_admin());
create policy "admin categories"  on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "public products" on public.products for select using (is_active or public.is_admin());
create policy "admin products"  on public.products for all using (public.is_admin()) with check (public.is_admin());

create policy "admin inventory" on public.inventory_movements for select using (public.is_admin());
create policy "admin coupons"   on public.coupons for all using (public.is_admin()) with check (public.is_admin());

create policy "own orders"   on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "admin orders" on public.orders for update using (public.is_admin()) with check (public.is_admin());
create policy "own order items" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

create policy "admin newsletter" on public.newsletter_subscribers for select using (public.is_admin());

-- Server-only functions: not callable by browsers.
revoke execute on function public.place_order from public, anon, authenticated;
revoke execute on function public.release_order_stock from public, anon, authenticated;
grant execute on function public.adjust_stock to authenticated;
grant execute on function public.admin_stats to authenticated;

-- =====================================================================
-- Storage: public bucket for product photos, writable by admins only.
-- =====================================================================
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true)
  on conflict (id) do nothing;
create policy "public read product images" on storage.objects for select using (bucket_id = 'product-images');
create policy "admin write product images" on storage.objects for insert with check (bucket_id = 'product-images' and public.is_admin());
create policy "admin update product images" on storage.objects for update using (bucket_id = 'product-images' and public.is_admin());
create policy "admin delete product images" on storage.objects for delete using (bucket_id = 'product-images' and public.is_admin());
