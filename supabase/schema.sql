-- AI Video Training: run this whole file in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text,
  price_tzs integer not null check (price_tzs > 0),
  features text[] not null default '{}',
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  package_id uuid not null references public.packages(id),
  amount_tzs integer not null check (amount_tzs > 0),
  phone text not null,
  provider text not null,
  external_id text unique not null,
  dalipay_uuid text unique,
  dalipay_reference text,
  status text not null default 'initiating' check (status in ('initiating','processing','success','failed')),
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  package_id uuid not null references public.packages(id),
  payment_id uuid not null unique references public.payments(id),
  status text not null default 'active' check (status in ('active','expired','cancelled')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.training_groups (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null unique references public.packages(id) on delete cascade,
  whatsapp_invite_url text not null,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.raw_user_meta_data->>'phone')
  on conflict (id) do update set full_name = excluded.full_name, phone = excluded.phone;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Idempotent: status polling may report the same success (no webhook).
create or replace function public.finalize_payment(p_payment_id uuid, p_new_status text)
returns void language plpgsql security definer set search_path = public
as $$
declare p public.payments%rowtype;
begin
  if p_new_status not in ('success','failed') then raise exception 'Invalid status'; end if;
  select * into p from public.payments where id = p_payment_id for update;
  if not found then raise exception 'Payment not found'; end if;

  if p_new_status = 'success' then
    update public.payments set status = 'success', updated_at = now() where id = p_payment_id;
    insert into public.subscriptions(user_id, package_id, payment_id, status)
    values (p.user_id, p.package_id, p.id, 'active')
    on conflict (payment_id) do nothing;
    insert into public.notifications(user_id, title, body)
    values (p.user_id, 'Malipo yamefanikiwa', 'Karibu kwenye mafunzo ya AI Video Training. Fungua dashboard yako kupata group la WhatsApp.');
  else
    update public.payments set status = 'failed', updated_at = now() where id = p_payment_id and status <> 'success';
  end if;
end;
$$;

alter table public.profiles enable row level security;
alter table public.packages enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.training_groups enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "profiles own read" on public.profiles;
create policy "profiles own read" on public.profiles for select to authenticated using (auth.uid() = id);
drop policy if exists "profiles own update" on public.profiles;
create policy "profiles own update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "packages public read" on public.packages;
create policy "packages public read" on public.packages for select to anon, authenticated using (is_active = true);
drop policy if exists "payments own read" on public.payments;
create policy "payments own read" on public.payments for select to authenticated using (auth.uid() = user_id);
drop policy if exists "subscriptions own read" on public.subscriptions;
create policy "subscriptions own read" on public.subscriptions for select to authenticated using (auth.uid() = user_id);
drop policy if exists "notifications own read" on public.notifications;
create policy "notifications own read" on public.notifications for select to authenticated using (auth.uid() = user_id);
drop policy if exists "notifications own update" on public.notifications;
create policy "notifications own update" on public.notifications for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Example starting packages. Prices are placeholders; edit them before launch.
insert into public.packages(name,slug,description,price_tzs,features,is_featured,sort_order)
values
('Basic','basic','Mafunzo ya kuanzia kwa wanaoanza kutumia AI.',15000,array['Misingi ya AI','Kutengeneza picha za AI','Mafunzo ya video','WhatsApp group'],false,1),
('Premium','premium','Mafunzo ya kina ya kutengeneza video za AI.',30000,array['Kila kitu Basic','Video za cinematic','AI storytelling','WhatsApp group la Premium'],true,2),
('VIP Masterclass','vip-masterclass','Mafunzo ya juu na mbinu za kutumia AI kibiashara.',50000,array['Kila kitu Premium','Advanced AI video','Kutengeneza matangazo','Namna ya kupata wateja','Support ya karibu'],false,3)
on conflict (slug) do nothing;

-- IMPORTANT: only service_role/server code should execute finalize_payment.
revoke all on function public.finalize_payment(uuid,text) from public, anon, authenticated;
grant execute on function public.finalize_payment(uuid,text) to service_role;