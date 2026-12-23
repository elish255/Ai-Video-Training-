-- AI Video Training: run this whole file in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.avt_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.avt_packages (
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

create table if not exists public.avt_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  package_id uuid not null references public.avt_packages(id),
  amount_tzs integer not null check (amount_tzs > 0),
  phone text not null,
  provider text not null,
  external_id text unique not null,
  dalipay_uuid text unique,
  dalipay_reference text,
  provider_reference text,
  gateway text not null default 'dalipay' check (gateway in ('dalipay','teenti','splashpay')),
  status text not null default 'initiating' check (status in ('initiating','processing','success','failed')),
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.avt_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  package_id uuid not null references public.avt_packages(id),
  payment_id uuid not null unique references public.avt_payments(id),
  status text not null default 'active' check (status in ('active','expired','cancelled')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.avt_training_groups (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null unique references public.avt_packages(id) on delete cascade,
  whatsapp_invite_url text not null,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.avt_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.avt_handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  -- This Supabase project is shared with other sites. Only signups made from this app get a profile here.
  if new.raw_user_meta_data->>'app' is distinct from 'avt' then
    return new;
  end if;

  insert into public.avt_profiles(id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.raw_user_meta_data->>'phone')
  on conflict (id) do update set full_name = excluded.full_name, phone = excluded.phone;
  return new;
end;
$$;

drop trigger if exists avt_on_auth_user_created on auth.users;
create trigger avt_on_auth_user_created after insert on auth.users
for each row execute procedure public.avt_handle_new_user();

-- Idempotent: status polling may report the same success (no webhook).
create or replace function public.avt_finalize_payment(p_payment_id uuid, p_new_status text)
returns void language plpgsql security definer set search_path = public
as $$
declare p public.avt_payments%rowtype;
begin
  if p_new_status not in ('success','failed') then raise exception 'Invalid status'; end if;
  select * into p from public.avt_payments where id = p_payment_id for update;
  if not found then raise exception 'Payment not found'; end if;

  -- Polling can report the same final state repeatedly. Finalize only once.
  if p.status in ('success','failed') then return; end if;

  if p_new_status = 'success' then
    update public.avt_payments set status = 'success', updated_at = now() where id = p_payment_id;
    insert into public.avt_subscriptions(user_id, package_id, payment_id, status)
    values (p.user_id, p.package_id, p.id, 'active')
    on conflict (payment_id) do nothing;
    insert into public.avt_notifications(user_id, title, body)
    values (p.user_id, 'Malipo yamefanikiwa', 'Karibu kwenye mafunzo ya AI Video Training. Fungua dashboard yako kupata group la WhatsApp.');
  else
    update public.avt_payments set status = 'failed', updated_at = now() where id = p_payment_id;
  end if;
end;
$$;

alter table public.avt_profiles enable row level security;
alter table public.avt_packages enable row level security;
alter table public.avt_payments enable row level security;
alter table public.avt_subscriptions enable row level security;
alter table public.avt_training_groups enable row level security;
alter table public.avt_notifications enable row level security;

create table if not exists public.avt_promo_videos (
 id uuid primary key default gen_random_uuid(), title text not null, description text,
 video_url text not null, is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.avt_site_settings (
 id integer primary key default 1 check (id=1), customer_whatsapp text not null default '', payment_provider text not null default 'dalipay' check (payment_provider in ('dalipay','splashpay')), updated_at timestamptz not null default now()
);
insert into public.avt_site_settings(id,customer_whatsapp) values(1,'') on conflict(id) do nothing;
alter table public.avt_promo_videos enable row level security;
alter table public.avt_site_settings enable row level security;

drop policy if exists "profiles own read" on public.avt_profiles;
create policy "profiles own read" on public.avt_profiles for select to authenticated using (auth.uid() = id);

drop policy if exists "packages public read" on public.avt_packages;
create policy "packages public read" on public.avt_packages for select to authenticated using (is_active = true);
drop policy if exists "promo videos public read" on public.avt_promo_videos;
create policy "promo videos public read" on public.avt_promo_videos for select to anon, authenticated using (is_active = true);
drop policy if exists "site settings public read" on public.avt_site_settings;
create policy "site settings public read" on public.avt_site_settings for select to anon, authenticated using (true);
revoke select on table public.avt_site_settings from public, anon, authenticated;
revoke select (customer_whatsapp) on table public.avt_site_settings from public, anon, authenticated;
grant select (payment_provider) on table public.avt_site_settings to anon, authenticated;
drop policy if exists "payments own read" on public.avt_payments;
create policy "payments own read" on public.avt_payments for select to authenticated using (auth.uid() = user_id);
drop policy if exists "subscriptions own read" on public.avt_subscriptions;
create policy "subscriptions own read" on public.avt_subscriptions for select to authenticated using (auth.uid() = user_id);
drop policy if exists "notifications own read" on public.avt_notifications;
create policy "notifications own read" on public.avt_notifications for select to authenticated using (auth.uid() = user_id);
drop policy if exists "notifications own update" on public.avt_notifications;
create policy "notifications own update" on public.avt_notifications for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Example starting packages. Prices are placeholders; edit them before launch.
insert into public.avt_packages(name,slug,description,price_tzs,features,is_featured,sort_order)
values
('Basic','basic','Mafunzo ya kuanzia kwa wanaoanza kutumia AI.',15000,array['Misingi ya AI','Kutengeneza picha za AI','Mafunzo ya video','WhatsApp group'],false,1),
('Premium','premium','Mafunzo ya kina ya kutengeneza video za AI.',30000,array['Kila kitu Basic','Video za cinematic','AI storytelling','WhatsApp group la Premium'],true,2),
('VIP Masterclass','vip-masterclass','Mafunzo ya juu na mbinu za kutumia AI kibiashara.',50000,array['Kila kitu Premium','Advanced AI video','Kutengeneza matangazo','Namna ya kupata wateja','Support ya karibu'],false,3)
on conflict (slug) do nothing;

-- IMPORTANT: only service_role/server code should execute avt_finalize_payment.
revoke all on function public.avt_finalize_payment(uuid,text) from public, anon, authenticated;
grant execute on function public.avt_finalize_payment(uuid,text) to service_role;
-- Admin role must be granted manually to a trusted account after signup:
-- update public.avt_profiles set role = 'admin' where id = (select id from auth.users where email = 'YOUR_ADMIN_EMAIL');
-- The service-role key is used only by server-side admin APIs. Never expose it to the browser.

-- Public playback bucket. Uploads are restricted to the server-side service role.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('avt-training-videos','avt-training-videos',true,157286400,array['video/mp4','video/webm','video/quicktime','video/x-m4v'])
on conflict (id) do update set public=true,file_size_limit=157286400,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "avt_admin_video_upload" on storage.objects;
create policy "avt_admin_video_upload" on storage.objects for insert to authenticated
with check (bucket_id='avt-training-videos' and exists (select 1 from public.avt_profiles p where p.id=auth.uid() and p.role='admin'));
drop policy if exists "avt_admin_video_delete" on storage.objects;
create policy "avt_admin_video_delete" on storage.objects for delete to authenticated
using (bucket_id='avt-training-videos' and exists (select 1 from public.avt_profiles p where p.id=auth.uid() and p.role='admin'));
