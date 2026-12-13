-- =====================================================================
-- Shopex: Customer Wallet (balance, ledger, atomic checkout & refunds)
-- Run this in Supabase SQL Editor.
-- =====================================================================

alter table public.profiles
  add column if not exists wallet_balance int not null default 0 check (wallet_balance >= 0);

-- Prevent users from modifying their own wallet_balance or role via RLS
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select role from public.profiles where id = auth.uid())
    and wallet_balance = (select wallet_balance from public.profiles where id = auth.uid())
  );

alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
  check (payment_method in ('online','cod','wallet'));

create table if not exists public.wallet_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount int not null,
  balance_after int not null,
  kind text not null check (kind in ('topup','purchase','refund')),
  note text,
  reference_id text unique,
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists wallet_transactions_user_idx
  on public.wallet_transactions(user_id, created_at desc);

alter table public.wallet_transactions enable row level security;
drop policy if exists "own wallet transactions" on public.wallet_transactions;
create policy "own wallet transactions" on public.wallet_transactions
  for select using (user_id = auth.uid() or public.is_admin());

-- Server-only atomic wallet credit (idempotent by reference_id)
create or replace function public.credit_wallet(
  p_user_id uuid,
  p_amount int,
  p_kind text,
  p_note text,
  p_ref text,
  p_order_id uuid default null
) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_bal int;
begin
  if p_amount <= 0 then raise exception 'BAD_AMOUNT'; end if;
  if p_ref is not null and exists (select 1 from wallet_transactions where reference_id = p_ref) then
    select wallet_balance into v_bal from profiles where id = p_user_id;
    return coalesce(v_bal, 0);
  end if;

  insert into profiles (id) values (p_user_id) on conflict (id) do nothing;
  update profiles set wallet_balance = wallet_balance + p_amount
    where id = p_user_id returning wallet_balance into v_bal;

  insert into wallet_transactions (user_id, amount, balance_after, kind, note, reference_id, order_id)
  values (p_user_id, p_amount, v_bal, p_kind, p_note, p_ref, p_order_id);
  return v_bal;
end $$;

-- Update place_order to support p_payment_method = 'wallet' atomically
create or replace function public.place_order(
  p_user_id uuid,
  p_email text, p_phone text, p_name text, p_address jsonb,
  p_items jsonb, p_coupon text, p_payment_method text,
  p_free_shipping_min int, p_shipping_fee int, p_cod_fee int
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_item jsonb; v_prod public.products; v_qty int;
  v_subtotal int := 0; v_discount int := 0; v_shipping int; v_cod int := 0; v_total int;
  v_coupon public.coupons; v_order public.orders; v_bal int;
begin
  if jsonb_array_length(p_items) = 0 then raise exception 'EMPTY_CART'; end if;
  if p_payment_method = 'wallet' and p_user_id is null then raise exception 'AUTH_REQUIRED'; end if;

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
      v_discount := ((v_subtotal * v_coupon.value) / 10000) * 100;
      if v_coupon.max_discount is not null then v_discount := least(v_discount, v_coupon.max_discount); end if;
    else
      v_discount := least(v_coupon.value, v_subtotal);
    end if;
    update coupons set used_count = used_count + 1 where code = v_coupon.code;
  end if;

  v_shipping := case when v_subtotal - v_discount >= p_free_shipping_min then 0 else p_shipping_fee end;
  if p_payment_method = 'cod' then v_cod := p_cod_fee; end if;
  v_total := v_subtotal - v_discount + v_shipping + v_cod;

  if p_payment_method = 'wallet' then
    select wallet_balance into v_bal from profiles where id = p_user_id for update;
    if not found or v_bal < v_total then raise exception 'INSUFFICIENT_WALLET'; end if;
    update profiles set wallet_balance = wallet_balance - v_total where id = p_user_id returning wallet_balance into v_bal;
  end if;

  insert into orders (user_id, email, phone, customer_name, shipping_address, subtotal, discount,
                      shipping_fee, cod_fee, total, coupon_code, payment_method, payment_status, status)
  values (p_user_id, lower(p_email), p_phone, p_name, p_address, v_subtotal, v_discount,
          v_shipping, v_cod, v_total,
          nullif(upper(coalesce(p_coupon,'')),''), p_payment_method,
          case when p_payment_method = 'wallet' then 'paid' else 'pending' end,
          case when p_payment_method in ('cod','wallet') then 'confirmed' else 'pending' end)
  returning * into v_order;

  if p_payment_method = 'wallet' then
    insert into wallet_transactions (user_id, amount, balance_after, kind, note, reference_id, order_id)
    values (p_user_id, -v_total, v_bal, 'purchase', 'Order ' || v_order.order_number, 'order_' || v_order.id::text, v_order.id);
  end if;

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

-- Refund wallet balance automatically when a wallet order is cancelled or returned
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
  if v_order.payment_method = 'wallet' and v_order.payment_status = 'paid' and v_order.user_id is not null and v_order.total > 0 then
    perform public.credit_wallet(v_order.user_id, v_order.total, 'refund', 'Refund for ' || v_order.order_number, 'refund_' || p_order_id::text, p_order_id);
    update orders set payment_status = 'refunded' where id = p_order_id;
  end if;
  update orders set stock_released = true where id = p_order_id;
end $$;

-- Update admin_stats to include paid wallet orders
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

revoke execute on function public.credit_wallet from public, anon, authenticated;
notify pgrst, 'reload schema';
